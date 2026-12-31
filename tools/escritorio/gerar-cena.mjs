#!/usr/bin/env node
// Converte a arte aprovada de docs/v2/telas/1985 em componentes React.
//
//   node tools/escritorio/gerar-cena.mjs
//
// Entrada: cena.svg (a cena sem interface, estado "março, 2/5") e as duas variantes que as telas aprovadas mostram
// (desktop-conversa.html = janeiro, desktop-porta.html = dezembro, 5/5).
// Saída: resources/js/escritorio/1985/Arte1985.tsx (GERADO: não edite à mão; mude a arte e rode de novo).
//
// O que o script faz de propósito:
//  - separa o dev (que o motor move) do resto do cenário;
//  - troca as peças que mudam com o progresso (calendário, tela do XT, impressora, janela e porta) por três variantes;
//  - junta os ladrilhos do piso em dois `<path>` (menos nós SVG);
//  - acrescenta a etiqueta do Hello na tela do XT (o Passeio abre ali);
//  - converte atributos para JSX. A arte não leva evento, script, foreignObject nem href: o contrato E9 confere.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const telas = `${raiz}/docs/v2/telas/1985`;
const ler = (f) => readFileSync(`${telas}/${f}`, 'utf8');

const dentroDoSvg = (s) => s.replace(/^[\s\S]*?<svg\b[^>]*>/, '').replace(/<\/svg>[\s\S]*$/, '').replace(/<title>[\s\S]*?<\/title>/, '');
const svgDoHtml = (f) => dentroDoSvg(ler(f).match(/<svg class="e1985-cena"[\s\S]*?<\/svg>/)[0]);

const base = dentroDoSvg(ler('cena.svg'));
const jan = svgDoHtml('desktop-conversa.html');
const dez = svgDoHtml('desktop-porta.html');

/** Acha `<g id="x"...>...</g>` com a profundidade certa. Devolve [inicio, fim) no texto. */
function grupo(s, id) {
    const i = s.indexOf(`<g id="${id}"`);
    if (i < 0) throw new Error(`grupo ${id} não existe`);
    let prof = 0;
    for (const m of s.slice(i).matchAll(/<g\b|<\/g>/g)) {
        prof += m[0] === '<g' ? 1 : -1;
        if (prof === 0) return [i, i + m.index + m[0].length];
    }
    throw new Error(`grupo ${id} não fecha`);
}
const textoDe = (s, id) => {
    const [a, b] = grupo(s, id);
    return s.slice(a, b);
};

// ---------- JSX
const camel = (n) => n.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
function jsx(s) {
    // Separa tags de texto: o texto escapa `>`, `{` e `}` (a arte tem "A>_" na tela do XT).
    return s
        .split(/(<[^<>]+>)/)
        .map((parte) => {
            if (!parte.startsWith('<')) return parte.replace(/>/g, '&gt;').replace(/\{/g, '&#123;').replace(/\}/g, '&#125;');
            const m = parte.match(/^<(\/?)([A-Za-z][\w]*)([\s\S]*?)(\/?)>$/);
            if (!m) throw new Error(`tag estranha: ${parte.slice(0, 60)}`);
            const [, fecha, tag, attrs, auto] = m;
            if (fecha) return `</${tag}>`;
            return `<${tag}${attrs.replace(/\s([a-z][\w-]*)=/g, (a, n) => ` ${camel(n)}=`).replace(/\s+$/, '')}${auto ? ' /' : ''}>`;
        })
        .join('')
        .replace(/ \/ \/>/g, ' />');
}

// ---------- o dev sai da cena
const [da, db] = grupo(base, 'dev');
const grupoDoDev = base.slice(da, db);
const internoDoDev = grupoDoDev.replace(/^<g id="dev"\s*>/, '').replace(/<\/g>$/, '');

// ---------- ladrilhos do piso viram dois paths
function juntarPiso(s) {
    const por = new Map();
    let primeiro = -1;
    const novo = s.replace(/<rect x="(-?\d+(?:\.\d+)?)" y="(\d+)" width="96" height="44" fill="(#[0-9A-Fa-f]{6})"\s*\/>/g, (m, x, y, cor, pos) => {
        if (primeiro < 0) primeiro = pos;
        por.set(cor, `${por.get(cor) ?? ''}M${x} ${y}h96v44h-96z`);
        return '@@PISO@@';
    });
    let n = 0;
    return novo.replace(/@@PISO@@/g, () => (n++ === 0 ? [...por].map(([cor, d]) => `<path d="${d}" fill="${cor}" />`).join('') : ''));
}

// ---------- retângulos e círculos de mesma cor viram um `<path>` (ENZ-232: menos nós de DOM, mesmo desenho)
// Uma forma só sobe para um `<path>` anterior de mesmo tipo e mesmos atributos se nenhuma forma pintada no meio tiver a
// caixa encostando na dela: a ordem de pintura de quem se sobrepõe não muda. Quem não tem caixa conhecida (`<g>`, `<text>`,
// `<clipPath>`, path com comando raro) é barreira. Forma translúcida só junta com quem não a toca. O raio de 1 px dos
// cantos (rx="1") some na junção: é invisível a 1280 px e a arte é chapada.
const NUM = /^-?\d+(\.\d+)?$/;
const lerAttrs = (t) => Object.fromEntries([...t.matchAll(/([\w-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]]));
const encosta = (a, b) => a[0] <= b[2] + 1 && b[0] <= a[2] + 1 && a[1] <= b[3] + 1 && b[1] <= a[3] + 1;

/** Caixa conservadora (inclui pontos de controle) de um `d` só com M L H V C S Q T A Z (maiúsculas e minúsculas). Null se não souber. */
function caixaDoPath(d) {
    const tokens = [...d.matchAll(/([MmLlHhVvCcSsQqTtAaZz])|(-?\d*\.?\d+(?:e-?\d+)?)/g)].map((m) => m[1] ?? Number(m[2]));
    const qtd = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
    let x = 0, y = 0, ix = 0, iy = 0, cmd = null, i = 0;
    const xs = [], ys = [];
    const ponto = (px, py) => { xs.push(px); ys.push(py); };
    while (i < tokens.length) {
        if (typeof tokens[i] === 'string') cmd = tokens[i++];
        else if (cmd === null || cmd === 'Z' || cmd === 'z') return null;
        const U = cmd.toUpperCase(), rel = cmd !== U;
        if (U === 'Z') { x = ix; y = iy; continue; }
        const n = qtd[U];
        const v = tokens.slice(i, i + n);
        if (v.length < n || v.some((t) => typeof t !== 'number')) return null;
        i += n;
        const ox = rel ? x : 0, oy = rel ? y : 0;
        if (U === 'H') x = v[0] + ox;
        else if (U === 'V') y = v[0] + oy;
        else if (U === 'A') { const r = Math.max(v[0], v[1]); const nx = v[5] + ox, ny = v[6] + oy; ponto(x - r, y - r); ponto(x + r, y + r); ponto(nx - r, ny - r); ponto(nx + r, ny + r); x = nx; y = ny; }
        else {
            for (let k = 0; k < n; k += 2) ponto(v[k] + ox, v[k + 1] + oy);
            x = v[n - 2] + ox; y = v[n - 1] + oy;
        }
        if (U === 'M') { ix = x; iy = y; cmd = rel ? 'l' : 'L'; }
        ponto(x, y);
    }
    return xs.length ? [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] : null;
}

/** Caixa de uma forma pintada, com a folga do traço. Null = barreira. */
function caixaDe(tag, at) {
    const folga = at.stroke && at.stroke !== 'none' ? Number(at['stroke-width'] ?? 1) / 2 : 0;
    if (at.transform || at.clipPath || at['clip-path']) return null;
    let c = null;
    if (tag === 'rect' && ['x', 'y', 'width', 'height'].every((k) => NUM.test(at[k] ?? ''))) c = [+at.x, +at.y, +at.x + +at.width, +at.y + +at.height];
    else if (tag === 'circle' && ['cx', 'cy', 'r'].every((k) => NUM.test(at[k] ?? ''))) c = [+at.cx - +at.r, +at.cy - +at.r, +at.cx + +at.r, +at.cy + +at.r];
    else if (tag === 'ellipse' && ['cx', 'cy', 'rx', 'ry'].every((k) => NUM.test(at[k] ?? ''))) c = [+at.cx - +at.rx, +at.cy - +at.ry, +at.cx + +at.rx, +at.cy + +at.ry];
    else if (tag === 'path' && at.d) c = caixaDoPath(at.d);
    else if (tag === 'line' && ['x1', 'y1', 'x2', 'y2'].every((k) => NUM.test(at[k] ?? ''))) c = [Math.min(+at.x1, +at.x2), Math.min(+at.y1, +at.y2), Math.max(+at.x1, +at.x2), Math.max(+at.y1, +at.y2)];
    return c ? [c[0] - folga, c[1] - folga, c[2] + folga, c[3] + folga] : null;
}

function juntarFormas(s) {
    const saida = []; // pedaços de texto e, onde cabe, entradas {run}
    let camada = []; // formas pintadas desde a última barreira, em ordem: { caixa, run? }
    const barreira = () => { camada = []; };
    const re = /<(rect|circle|ellipse|path|line)\b([^>]*?)\s*\/>|<[^<>]+>|[^<]+/g;
    for (const m of s.matchAll(re)) {
        const [tudo, tag, bruto] = m;
        if (!tag) {
            // `<text>` e o texto dentro dele, `<g>`, `</g>`, `<clipPath>`...: barreira.
            saida.push(tudo);
            if (tudo.trim() !== '') barreira();
            continue;
        }
        const at = lerAttrs(bruto);
        const caixa = caixaDe(tag, at);
        const rectOuCirculo = tag === 'rect' || tag === 'circle';
        const resto = Object.entries(at).filter(([k]) => !(tag === 'rect' ? ['x', 'y', 'width', 'height'] : ['cx', 'cy', 'r']).includes(k)).filter(([k, v]) => !(k === 'rx' && v === '1')).map(([k, v]) => ` ${k}="${v}"`).join('');
        const simples = rectOuCirculo && caixa && !(at.rx && at.rx !== '1') && !at.ry;
        if (!simples) {
            saida.push(tudo);
            if (caixa) camada.push({ caixa }); else barreira();
            continue;
        }
        const d = tag === 'rect' ? `M${at.x} ${at.y}h${at.width}v${at.height}h-${at.width}z` : `M${+at.cx - +at.r} ${at.cy}a${at.r} ${at.r} 0 1 0 ${2 * at.r} 0a${at.r} ${at.r} 0 1 0 -${2 * at.r} 0z`;
        const chave = tag + resto;
        const translucida = /rgba|opacity/.test(resto);
        let alvo = -1;
        for (let k = camada.length - 1; k >= 0; k--) {
            const c = camada[k];
            if (c.run && c.run.chave === chave && !(translucida && c.run.caixas.some((b) => encosta(b, caixa)))) { alvo = k; break; }
            if (encosta(c.caixa ?? [0, 0, 0, 0], caixa) && !(c.run && c.run.chave === chave && !translucida)) break;
        }
        if (alvo >= 0) {
            const run = camada[alvo].run;
            run.itens.push({ orig: tudo, d });
            run.caixas.push(caixa);
            camada[alvo].caixa = [Math.min(camada[alvo].caixa[0], caixa[0]), Math.min(camada[alvo].caixa[1], caixa[1]), Math.max(camada[alvo].caixa[2], caixa[2]), Math.max(camada[alvo].caixa[3], caixa[3])];
        } else {
            const run = { chave, resto, itens: [{ orig: tudo, d }], caixas: [caixa], lugar: saida.length };
            saida.push(run);
            camada.push({ caixa, run });
        }
    }
    return saida.map((p) => (typeof p === 'string' ? p : p.itens.length === 1 ? p.itens[0].orig : `<path d="${p.itens.map((r) => r.d).join('')}"${p.resto} />`)).join('');
}
const juntarRetangulos = juntarFormas;

// ---------- as peças que variam
const VARIAVEIS = ['obj-calendario', 'obj-janela', 'obj-xt', 'obj-matricial', 'obj-porta'];
const variantes = {
    'obj-calendario': { jan: textoDe(jan, 'obj-calendario'), mar: textoDe(base, 'obj-calendario'), dez: textoDe(dez, 'obj-calendario') },
    'obj-janela': { jan: textoDe(base, 'obj-janela'), mar: textoDe(base, 'obj-janela'), dez: textoDe(dez, 'obj-janela') },
    'obj-xt': { jan: textoDe(jan, 'obj-xt'), mar: textoDe(base, 'obj-xt'), dez: textoDe(dez, 'obj-xt') },
    'obj-matricial': { jan: textoDe(jan, 'obj-matricial'), mar: textoDe(base, 'obj-matricial'), dez: textoDe(dez, 'obj-matricial') },
    'obj-porta': { jan: textoDe(base, 'obj-porta'), mar: textoDe(base, 'obj-porta'), dez: textoDe(dez, 'obj-porta') },
};

// A etiqueta da porta traz o contador baked ("2/5"): vira expressão (depois do JSX, que escaparia a chave).
const comContador = (s) => s.replace(/>2\/5<\/text>/, '>{feitas}/5</text>');

let sem = base;
const cortes = [grupo(sem, 'dev'), ...VARIAVEIS.map((id) => grupo(sem, id))].sort((a, b) => b[0] - a[0]);
const marcas = {};
for (const [a, b] of cortes) {
    const id = sem.slice(a).match(/^<g id="([^"]+)"/)[1];
    marcas[id] = `@@${id}@@`;
    sem = sem.slice(0, a) + `@@${id}@@` + sem.slice(b);
}
sem = juntarRetangulos(juntarPiso(sem));

// O Hello na tela do XT: o Passeio (obj-passeio) abre aqui. As telas aprovadas não o desenharam e o botão ficava sobre um
// pedaço vazio da tela. Etiqueta no canto de cima da tela, na cor do fósforo, no mesmo gesto do `Hello` de 1989.
const HELLO = '<rect x="786" y="397" width="50" height="16" fill="#5CFF8F" rx="8"/><text x="811" y="409" font-family="IBM Plex Mono,monospace" font-size="13" font-weight="700" fill="#07130B" text-anchor="middle" >Hello</text>';
const comHello = (t) => t.replace(/<\/g>$/, `${HELLO}</g>`);

function jsxDaVariante(id, estado) {
    const original = id === 'obj-xt' ? comHello(variantes[id][estado]) : variantes[id][estado];
    const t = jsx(juntarRetangulos(original).replace(/^<g id="[^"]+"\s*>/, `<g id="${id}">`));
    return id === 'obj-porta' ? comContador(t) : t;
}

let corpo = jsx(sem).replace('@@dev@@', '');
for (const id of VARIAVEIS) {
    const expr = `{epoca === 'dez' ? (${jsxDaVariante(id, 'dez')}) : epoca === 'jan' ? (${jsxDaVariante(id, 'jan')}) : (${jsxDaVariante(id, 'mar')})}`;
    corpo = corpo.replace(`@@${id}@@`, expr);
}
if (corpo.includes('@@')) throw new Error('sobrou marca na arte');

// Os ids dos grupos de objeto não fazem sentido dentro do SVG decorativo (o botão é HTML): saem do DOM.
const semIds = (s) => s.replace(/<g id="obj-[a-z-]+"\s*>/g, '<g>');

// Um `<g>` sem atributo não muda nada no desenho: sai do DOM, com o `</g>` que casa com ele (a profundidade confere).
// Fica o `<g>` logo depois de `(`: é a raiz única de cada variante dentro do ternário.
function desembrulhar(s) {
    const pilha = [];
    const cortes = [];
    for (const m of s.matchAll(/<g\b[^>]*>|<\/g>/g)) {
        if (m[0] === '</g>') {
            const abre = pilha.pop();
            if (abre.simples) cortes.push(abre, { i: m.index, len: 4 });
        } else pilha.push({ i: m.index, len: m[0].length, simples: m[0] === '<g>' && s[m.index - 1] !== '(' });
    }
    return cortes.sort((a, b) => b.i - a.i).reduce((t, c) => t.slice(0, c.i) + t.slice(c.i + c.len), s);
}

const arquivo = `// GERADO por tools/escritorio/gerar-cena.mjs a partir de docs/v2/telas/1985 (cena.svg, desktop-conversa.html e
// desktop-porta.html). Não edite à mão: mude a arte e rode o script de novo.
//
// É só desenho: nenhum evento, script, foreignObject nem endereço externo. Os objetos que o jogador toca são botões
// HTML por cima (motor/Cena.tsx), com a área de docs/escritorios/1985.json.

/** O calendário tem três folhas: janeiro (0 e 1 tarefa feita), março (2 a 4) e dezembro (5 de 5, com a porta aberta). */
export type EpocaDoCenario = 'jan' | 'mar' | 'dez';

export function cenarioDe(feitas: number): EpocaDoCenario {
    return feitas >= 5 ? 'dez' : feitas >= 2 ? 'mar' : 'jan';
}

export function Cenario1985({ epoca, feitas }: { epoca: EpocaDoCenario; feitas: number }) {
    return (
        <>
            ${desembrulhar(semIds(corpo))}
        </>
    );
}

/** O dev, de costas, na cadeira do XT. O motor o move por \`transform\`; a âncora (o chão sob a cadeira) fica em docs/escritorios/1985.json. */
export function Dev1985() {
    return (
        <>
            ${desembrulhar(jsx(juntarRetangulos(internoDoDev)))}
        </>
    );
}
`;
writeFileSync(`${raiz}/resources/js/escritorio/1985/Arte1985.tsx`, arquivo);
const nos = (arquivo.match(/<(rect|circle|ellipse|path|text|g|line|polygon)\b/g) ?? []).length;
console.log(`Arte1985.tsx escrito (${(arquivo.length / 1024).toFixed(1)} KB, ${nos} tags no código, 3 variantes das peças que mudam).`);
