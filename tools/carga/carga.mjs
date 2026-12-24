#!/usr/bin/env node
// Teste de carga do hello.* (ENZ-151). Node puro, sem dependências e sem conexão com banco: fala só HTTP.
//
// Cada "visitante virtual" (VU) cria um visitante, abre a fase (asm ou sql) e envia tentativas com a solução
// de docs/tarefas.v2.json. A rampa é uma lista de etapas "VUs x segundos". O LEIA-ME.md explica tudo.
//
// Uso:
//   node tools/carga/carga.mjs --rampa "1x20,3x20,5x20"
//   node tools/carga/carga.mjs --alvo http://127.0.0.1:8010 --rampa "2x30" --fracao-sql 0.5 --saida /caminho/r.json

import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const LOOPBACK = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);

// ---------- opções ----------

function lerOpcoes(argv) {
  const lidas = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) throw new Error(`argumento inesperado: ${a}`);
    const chave = a.slice(2);
    const proximo = argv[i + 1];
    if (proximo === undefined || proximo.startsWith('--')) {
      lidas[chave] = true;
    } else {
      lidas[chave] = proximo;
      i++;
    }
  }
  const ajuda = lidas.ajuda !== undefined;
  const opc = {
    alvo: lidas.alvo ?? 'http://127.0.0.1:8010',
    rampa: lidas.rampa ?? '1x20,3x20,5x20',
    fracaoSql: Number(lidas['fracao-sql'] ?? 0.5),
    tarefaSql: lidas['tarefa-sql'] ?? 'sql-4',
    esperaMs: Number(lidas['espera-ms'] ?? 3000),
    visitantesPorMinuto: Number(lidas['visitantes-por-minuto'] ?? 25),
    ipPorUsuario: lidas['ip-por-usuario'] === undefined ? null : lidas['ip-por-usuario'] !== 'nao',
    timeoutMs: Number(lidas['timeout-ms'] ?? 90000),
    saida: lidas.saida ?? null,
    permitirRemoto: lidas['permitir-remoto'] === true,
    ajuda,
  };
  return opc;
}

const opc = lerOpcoes(process.argv.slice(2));

if (opc.ajuda) {
  console.log('Uso: node tools/carga/carga.mjs [--alvo URL] [--rampa "NxS,NxS"] [--fracao-sql 0.5] [--tarefa-sql sql-4]');
  console.log('     [--espera-ms 3000] [--visitantes-por-minuto 25] [--ip-por-usuario sim|nao] [--timeout-ms 90000]');
  console.log('     [--saida arquivo.json] [--permitir-remoto]   (o LEIA-ME.md traz os detalhes)');
  process.exit(0);
}

const url = new URL(opc.alvo);
const hostLocal = LOOPBACK.has(url.hostname);
if (!hostLocal && !opc.permitirRemoto) {
  console.error(`Recusado: o alvo ${opc.alvo} não é localhost. Para apontar a um servidor remoto, use --permitir-remoto,`);
  console.error('e só depois de ler "Antes de rodar" no LEIA-ME.md (nunca o banco de desenvolvimento nem produção sem aviso).');
  process.exit(2);
}
// Atrás de um proxy (Render), o IP vem do X-Forwarded-For que o proxy acrescenta: não se forja um IP por usuário.
const ipPorUsuario = opc.ipPorUsuario ?? hostLocal;

const etapas = [];
{
  let inicio = 0;
  for (const parte of opc.rampa.split(',')) {
    const m = /^\s*(\d+)\s*x\s*(\d+)\s*$/i.exec(parte);
    if (!m) throw new Error(`rampa inválida "${parte}": use NxS, por exemplo "1x20,5x30"`);
    const vus = Number(m[1]);
    const s = Number(m[2]);
    if (vus < 1 || vus > 500 || s < 1) throw new Error(`rampa fora do limite: ${parte} (VUs de 1 a 500, segundos >= 1)`);
    etapas.push({ indice: etapas.length + 1, vus, inicio, fim: inicio + s * 1000 });
    inicio += s * 1000;
  }
}
const duracaoMs = etapas.at(-1).fim;
const vusMaximos = Math.max(...etapas.map((e) => e.vus));

// ---------- tarefas (solução de referência, lida do repositório) ----------

const catalogo = JSON.parse(readFileSync(join(RAIZ, 'docs', 'tarefas.v2.json'), 'utf8'));
const porId = new Map();
for (const fase of catalogo) {
  for (const t of fase.tarefas) porId.set(t.id, { id: t.id, fase: fase.fase, codigo: t.solucao });
}
const tarefasAsm = [...porId.values()].filter((t) => t.fase === 1).map((t) => t.id);
if (!porId.has(opc.tarefaSql)) throw new Error(`tarefa de SQL "${opc.tarefaSql}" não existe em docs/tarefas.v2.json`);

// ---------- utilidades ----------

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const agora = () => performance.now();

function percentil(valores, p) {
  if (valores.length === 0) return null;
  const ordenado = [...valores].sort((a, b) => a - b);
  return ordenado[Math.max(0, Math.ceil((p / 100) * ordenado.length) - 1)];
}

function ipDoUsuario(indice) {
  // 10.200.x.y: um IP por visitante virtual, só para o teste local (ver LEIA-ME.md).
  return `10.200.${Math.floor(indice / 250)}.${(indice % 250) + 1}`;
}

// Cadência de criação de visitantes, para não passar de N por minuto (limite de 30/min por IP).
let proximoSlot = 0;
async function esperarVagaDeVisitante() {
  const intervalo = 60000 / opc.visitantesPorMinuto;
  const agoraMs = Date.now();
  const alvo = Math.max(agoraMs, proximoSlot);
  proximoSlot = alvo + intervalo;
  if (alvo > agoraMs) await dormir(alvo - agoraMs);
}

// ---------- amostras ----------

const amostras = [];

// A etapa vem do relógio, não de uma variável compartilhada: cada pedido cai na etapa em que foi enviado.
function registrar(grupo, ms, status, situacao = null, falhos = null) {
  const etapa = estadoEm(agora() - inicioExecucao);
  amostras.push({ grupo, etapa: etapa ? etapa.indice : 0, ms, status, situacao, falhos });
}

// ---------- sessão HTTP com cookies (um por visitante virtual) ----------

class Sessao {
  constructor(indice) {
    this.indice = indice;
    this.cookies = new Map();
  }

  absorver(res) {
    for (const linha of res.headers.getSetCookie?.() ?? []) {
      const [par, ...atributos] = linha.split(';');
      const igual = par.indexOf('=');
      if (igual < 1) continue;
      const nome = par.slice(0, igual).trim();
      const valor = par.slice(igual + 1).trim();
      const expirado = atributos.some((a) => /^\s*max-age\s*=\s*0\s*$/i.test(a));
      if (expirado || valor === '') this.cookies.delete(nome);
      else this.cookies.set(nome, valor);
    }
  }

  xsrf() {
    const v = this.cookies.get('XSRF-TOKEN');
    return v === undefined ? null : decodeURIComponent(v);
  }

  async pedir(metodo, caminho, { json = null, html = true } = {}) {
    const cabecalhos = { Accept: html ? 'text/html' : 'application/json' };
    if (ipPorUsuario) cabecalhos['X-Forwarded-For'] = ipDoUsuario(this.indice);
    if (this.cookies.size > 0) {
      cabecalhos.Cookie = [...this.cookies].map(([n, v]) => `${n}=${v}`).join('; ');
    }
    if (metodo !== 'GET') {
      const token = this.xsrf();
      if (token) cabecalhos['X-XSRF-TOKEN'] = token;
    }
    if (json !== null) cabecalhos['Content-Type'] = 'application/json';

    const t0 = agora();
    let res = null;
    let corpo = '';
    let falha = null;
    try {
      res = await fetch(opc.alvo + caminho, {
        method: metodo,
        redirect: 'manual',
        headers: cabecalhos,
        body: json === null ? undefined : JSON.stringify(json),
        signal: AbortSignal.timeout(opc.timeoutMs),
      });
      this.absorver(res);
      corpo = await res.text();
    } catch (e) {
      falha = e?.name === 'TimeoutError' || e?.name === 'AbortError' ? 'timeout' : 'rede';
    }
    const ms = agora() - t0;
    return { ms, status: falha ?? res.status, corpo, res, falha };
  }

  async criarVisitante() {
    await esperarVagaDeVisitante();
    await this.pedir('GET', '/', { html: true }); // entrega o XSRF-TOKEN
    const r = await this.pedir('POST', '/visitante', { html: false });
    registrar('criar-visitante', r.ms, r.status);
    if (r.status === 429) {
      await dormir(segundosDeEspera(r.res) * 1000);
      return false;
    }
    return r.status === 302;
  }

  async abrirFase(numero) {
    const r = await this.pedir('GET', `/fase/${numero}`, { html: true });
    registrar(numero === 1 ? 'abrir-fase-asm' : 'abrir-fase-sql', r.ms, r.status);
    return r;
  }

  async tentar(idTarefa) {
    const tarefa = porId.get(idTarefa);
    const r = await this.pedir('POST', `/tarefas/${idTarefa}/tentativas`, {
      json: { codigo: tarefa.codigo, chave: randomUUID() },
      html: false,
    });
    const grupo = tarefa.fase === 1 ? 'tentativa-asm' : 'tentativa-sql';
    let situacao = null;
    let falhos = null;
    // 201: tentativa nova; 200: reenvio com a mesma chave (a tentativa já existia).
    if (r.status === 200 || r.status === 201) {
      try {
        const json = JSON.parse(r.corpo);
        situacao = json.situacao ?? 'desconhecida';
        // Só os testes que falharam, com a mensagem que o jogador veria (para entender o "reprovada" sob carga).
        if (situacao !== 'aprovada') {
          falhos = (json.resultados ?? []).filter((x) => !x.passou).map((x) => `${x.nome}: ${x.mensagem ?? '(sem mensagem)'}`);
        }
      } catch {
        situacao = 'resposta-invalida';
      }
    } else if (r.status === 422 || r.status === 503) {
      try {
        situacao = JSON.parse(r.corpo).situacao ?? null;
      } catch {
        situacao = null;
      }
    }
    registrar(grupo, r.ms, r.status, situacao, falhos);
    if (r.status === 429) await dormir(segundosDeEspera(r.res) * 1000);
    return r;
  }
}

function segundosDeEspera(res) {
  const valor = Number(res?.headers?.get('retry-after') ?? 5);
  return Number.isFinite(valor) && valor > 0 ? Math.min(valor, 30) : 5;
}

// ---------- rampa e visitantes virtuais ----------

const inicioExecucao = agora();
const fimExecucao = inicioExecucao + duracaoMs;

function estadoEm(decorridoMs) {
  for (const e of etapas) if (decorridoMs < e.fim) return e;
  return null;
}

async function visitanteVirtual(indice) {
  let sessao = null;
  while (agora() < fimExecucao) {
    const decorrido = agora() - inicioExecucao;
    const etapa = estadoEm(decorrido);
    if (etapa === null) break;
    if (indice >= etapa.vus) {
      await dormir(500);
      continue;
    }
    if (sessao === null) {
      const nova = new Sessao(indice);
      if (!(await nova.criarVisitante())) continue;
      sessao = nova;
    }

    const usarSql = Math.random() < opc.fracaoSql;
    await sessao.abrirFase(usarSql ? 4 : 1);
    const alvo = usarSql ? opc.tarefaSql : tarefasAsm[Math.floor(Math.random() * tarefasAsm.length)];
    await sessao.tentar(alvo);

    // Espera entre iterações: com 3 s por padrão, um visitante fica bem abaixo de 30 tentativas por minuto.
    const espera = opc.esperaMs * (0.5 + Math.random());
    await dormir(espera);
  }
}

// ---------- relatório ----------

// Tentativas: "aprovada" e "reprovada" vêm do corretor (a solução de referência deve dar aprovada);
// "erro" é HTTP 200 com situacao "erro" (ex.: o banco descartável falhou no meio da correção).
// Visitante (302) e fase (200) contam como "ok". 429, 503, 5xx, timeout e rede são falhas de servidor.
function classificar(a) {
  if (a.status === 'timeout') return 'timeout';
  if (a.status === 'rede') return 'rede';
  if (a.status === 429) return '429';
  if (a.status === 503) return '503';
  if (a.status === 422) return '422';
  if (typeof a.status === 'number' && a.status >= 500) return '5xx';
  if (a.grupo.startsWith('tentativa')) {
    if (a.status !== 200 && a.status !== 201) return `outro (${a.status})`;
    if (a.situacao === 'aprovada') return 'aprovada';
    if (a.situacao === 'reprovada') return 'reprovada';
    return 'erro';
  }
  if (a.status === 200 || a.status === 302) return 'ok';
  return `outro (${a.status})`;
}

const FALHAS_DE_SERVIDOR = new Set(['erro', '429', '503', '5xx', 'timeout', 'rede']);

function resumir(lista) {
  const n = lista.length;
  const contagem = {};
  for (const a of lista) {
    const c = classificar(a);
    contagem[c] = (contagem[c] ?? 0) + 1;
  }
  // "outro (...)" (ex.: 419, 404, 302 inesperado) também é falha: quase sempre é o roteiro ou a configuração.
  const falhas = Object.entries(contagem)
    .filter(([c]) => FALHAS_DE_SERVIDOR.has(c) || c.startsWith('outro'))
    .reduce((s, [, v]) => s + v, 0);
  const ms = lista.map((a) => a.ms);
  return {
    n,
    p50: percentil(ms, 50),
    p95: percentil(ms, 95),
    contagem,
    taxaFalhaServidor: n === 0 ? null : (100 * falhas) / n,
  };
}

const grupos = ['criar-visitante', 'abrir-fase-asm', 'abrir-fase-sql', 'tentativa-asm', 'tentativa-sql'];

function formatarMs(v) {
  return v === null ? '-' : `${Math.round(v)}`;
}

function imprimirTabela(titulo, cabecalho, linhas) {
  console.log(`\n${titulo}`);
  console.log(`| ${cabecalho.join(' | ')} |`);
  console.log(`|${cabecalho.map(() => ' --- ').join('|')}|`);
  for (const l of linhas) console.log(`| ${l.join(' | ')} |`);
}

async function main() {
  const inicioIso = new Date().toISOString();
  console.log(`Alvo: ${opc.alvo} (${hostLocal ? 'local' : 'REMOTO'})`);
  console.log(`Rampa: ${etapas.map((e) => `${e.vus} VU(s) por ${(e.fim - e.inicio) / 1000} s`).join(', ')}`);
  console.log(`Tarefas: asm (${tarefasAsm.join(', ')}) com ${Math.round((1 - opc.fracaoSql) * 100)} %, ${opc.tarefaSql} com ${Math.round(opc.fracaoSql * 100)} %`);
  console.log(`IP por visitante virtual: ${ipPorUsuario ? 'sim (X-Forwarded-For, só para teste local)' : 'não'}`);
  console.log(`Início: ${inicioIso}`);

  const visitantes = [];
  for (let i = 0; i < vusMaximos; i++) visitantes.push(visitanteVirtual(i));
  await Promise.all(visitantes);
  const fim = new Date().toISOString();

  const porGrupo = Object.fromEntries(grupos.map((g) => [g, amostras.filter((a) => a.grupo === g)]));
  const linhasGrupo = grupos
    .filter((g) => porGrupo[g].length > 0)
    .map((g) => {
      const r = resumir(porGrupo[g]);
      const c = r.contagem;
      return [
        g, r.n, formatarMs(r.p50), formatarMs(r.p95),
        (c.ok ?? 0) + (c.aprovada ?? 0), c.reprovada ?? 0, c.erro ?? 0, c['429'] ?? 0, c['503'] ?? 0, c['422'] ?? 0,
        c['5xx'] ?? 0, (c.timeout ?? 0) + (c.rede ?? 0),
        Object.entries(c).filter(([k]) => k.startsWith('outro')).reduce((s, [, v]) => s + v, 0),
        r.taxaFalhaServidor === null ? '-' : `${r.taxaFalhaServidor.toFixed(1)} %`,
      ];
    });
  imprimirTabela(
    'Por tipo de pedido',
    ['pedido', 'n', 'p50 ms', 'p95 ms', 'ok/aprovada', 'reprovada', 'erro', '429', '503', '422', '5xx', 'timeout/rede', 'outro', 'falha (taxa)'],
    linhasGrupo,
  );

  const linhasEtapa = etapas.map((e) => {
    const doEtapa = amostras.filter((a) => a.etapa === e.indice);
    const tent = doEtapa.filter((a) => a.grupo.startsWith('tentativa'));
    const r = resumir(tent);
    const segundos = (e.fim - e.inicio) / 1000;
    return [
      e.indice, e.vus, `${segundos} s`, tent.length, (tent.length / segundos).toFixed(2),
      formatarMs(r.p50), formatarMs(r.p95), r.contagem['429'] ?? 0, r.contagem['503'] ?? 0,
      r.taxaFalhaServidor === null ? '-' : `${r.taxaFalhaServidor.toFixed(1)} %`,
    ];
  });
  // Testes que reprovaram com a solução de referência: conta por teste e mensagem (o que o jogador veria).
  const motivos = new Map();
  for (const a of amostras) for (const f of a.falhos ?? []) motivos.set(f, (motivos.get(f) ?? 0) + 1);
  if (motivos.size > 0) {
    const top = [...motivos].sort((a, b) => b[1] - a[1]).slice(0, 8);
    imprimirTabela(
      'Testes que reprovaram (solução de referência; sinal de capacidade, não de regra)',
      ['vezes', 'teste: mensagem'],
      top.map(([m, n]) => [n, m.replace(/\|/g, '/').slice(0, 220)]),
    );
  }

  imprimirTabela(
    'Por etapa da rampa (só tentativas)',
    ['etapa', 'VUs', 'duração', 'tentativas', 'tentativas/s', 'p50 ms', 'p95 ms', '429', '503', 'falha de servidor'],
    linhasEtapa,
  );

  if (opc.saida) {
    const dados = {
      alvo: opc.alvo,
      inicio: inicioIso,
      fim,
      rampa: etapas.map((e) => ({ vus: e.vus, segundos: (e.fim - e.inicio) / 1000 })),
      opcoes: { fracaoSql: opc.fracaoSql, tarefaSql: opc.tarefaSql, esperaMs: opc.esperaMs, visitantesPorMinuto: opc.visitantesPorMinuto, ipPorUsuario },
      grupos: Object.fromEntries(grupos.map((g) => [g, porGrupo[g].length ? resumir(porGrupo[g]) : null])),
      amostras: amostras.length,
      motivosDeReprovacao: Object.fromEntries(
        [...motivos].sort((a, b) => b[1] - a[1]).slice(0, 20),
      ),
    };
    writeFileSync(opc.saida, JSON.stringify(dados, null, 2));
    console.log(`\nResumo em JSON: ${opc.saida}`);
  }
}

main().catch((e) => {
  console.error('Falha no roteiro:', e);
  process.exit(1);
});
