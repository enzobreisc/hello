import type { ExecucaoDoAgente, PassoDoAgente } from '../tipos';
import { FalhaDeApi, cookie, falhaComum } from './api';

/** Um evento da partida (SSE): `event: tipo` + `data: json`. Formato em docs/agentes.md. */
export interface EventoDePartida {
    tipo: string;
    dados: Record<string, unknown>;
}

/** Quanto texto de resultado de ferramenta cabe na tela; o resto fica só no servidor. */
const LIMITE_DO_RESULTADO = 280;

/**
 * Lê um corpo `text/event-stream` e entrega cada evento inteiro assim que chega. Guarda o que sobrou entre
 * pedaços (um evento pode vir cortado no meio), aceita `\r\n` e `data:` em mais de uma linha, ignora
 * comentários (`:`) e descarta evento com JSON quebrado sem derrubar os seguintes.
 */
export async function lerEventos(corpo: ReadableStream<Uint8Array>, aoChegar: (e: EventoDePartida) => void): Promise<void> {
    const leitor = corpo.getReader();
    const decodificador = new TextDecoder();
    let resto = '';

    const processar = (bloco: string) => {
        let tipo = 'message';
        const dados: string[] = [];
        for (const linha of bloco.split('\n')) {
            if (linha === '' || linha.startsWith(':')) continue;
            const i = linha.indexOf(':');
            const campo = i === -1 ? linha : linha.slice(0, i);
            const valor = i === -1 ? '' : linha.slice(i + 1).replace(/^ /, '');
            if (campo === 'event') tipo = valor;
            else if (campo === 'data') dados.push(valor);
        }
        if (dados.length === 0) return;
        try {
            const json: unknown = JSON.parse(dados.join('\n'));
            if (typeof json === 'object' && json !== null && !Array.isArray(json)) {
                aoChegar({ tipo, dados: json as Record<string, unknown> });
            }
        } catch {
            // Evento corrompido: o próximo segue normalmente.
        }
    };

    const esvaziar = (final: boolean) => {
        resto = resto.replace(/\r\n?/g, '\n');
        const blocos = resto.split('\n\n');
        resto = final ? '' : (blocos.pop() ?? '');
        blocos.forEach(processar);
    };

    for (;;) {
        const { done, value } = await leitor.read();
        if (done) break;
        resto += decodificador.decode(value, { stream: true });
        esvaziar(false);
    }
    resto += decodificador.decode();
    esvaziar(true);
}

/**
 * Abre a partida. É POST, então não dá para usar `EventSource`: o corpo vem por `fetch` + `ReadableStream`.
 * Falha com `FalhaDeApi` (rede, sessão, limite por minuto, servidor); cancelar pelo `sinal` lança `AbortError`.
 */
export async function abrirPartida(corpo: { cenario?: string; pedido?: string }, sinal: AbortSignal): Promise<ReadableStream<Uint8Array>> {
    let resposta: Response;
    try {
        resposta = await fetch('/agentes/partida', {
            method: 'POST',
            credentials: 'same-origin',
            signal: sinal,
            headers: {
                Accept: 'text/event-stream',
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                'X-XSRF-TOKEN': cookie('XSRF-TOKEN') ?? '',
            },
            body: JSON.stringify(corpo),
        });
    } catch (e) {
        if (sinal.aborted) throw e;
        throw new FalhaDeApi('rede', 'Sem conexão com o servidor. Tente de novo.');
    }
    if (resposta.ok && resposta.body) {
        return resposta.body;
    }
    if (resposta.status === 401) {
        throw new FalhaDeApi('sessao', 'Entre como visitante para ver o agente trabalhar.');
    }
    let dados: Record<string, unknown> = {};
    try {
        dados = (await resposta.json()) as Record<string, unknown>;
    } catch {
        // Sem corpo JSON: o status basta.
    }
    throw falhaComum(resposta.status, dados, resposta.headers);
}

const texto = (v: unknown): string => (typeof v === 'string' ? v : '');
const numero = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

function resumir(valor: unknown): string {
    if (valor === undefined || valor === null) return '';
    const bruto = typeof valor === 'string' ? valor : JSON.stringify(valor);
    return bruto === '[]' || bruto === '{}' ? '' : bruto;
}

function cortar(t: string): string {
    const limpo = t.trim();
    return limpo.length > LIMITE_DO_RESULTADO ? `${limpo.slice(0, LIMITE_DO_RESULTADO)}…` : limpo;
}

/** Uma execução vazia, no instante em que a partida começa a ser pedida. */
export const execucaoVazia: ExecucaoDoAgente = { passos: [] };

/**
 * Aplica um evento à execução que a tela mostra: `texto` vira "pensou", `ferramenta` + `resultado` viram um
 * item "usou", e o `fim` traz tokens, custo, cota e o relato. Função pura: devolve uma execução nova.
 */
export function aplicarEvento(atual: ExecucaoDoAgente, e: EventoDePartida): ExecucaoDoAgente {
    const d = e.dados;
    const rodada = numero(d.n) || undefined;
    const proximo = (p: Omit<PassoDoAgente, 'n'>): PassoDoAgente => ({ ...p, n: atual.passos.length + 1 });

    switch (e.tipo) {
        case 'inicio':
            return { ...atual, gravada: d.origem === 'gravada', modelo: texto(d.modelo), passosMax: numero(d.passos_max) || undefined };
        case 'aviso':
            return { ...atual, aviso: texto(d.mensagem) };
        case 'texto':
            return { ...atual, passos: [...atual.passos, proximo({ tipo: 'pensamento', rodada, texto: texto(d.texto) })] };
        case 'ferramenta':
            return { ...atual, passos: [...atual.passos, proximo({ tipo: 'ferramenta', rodada, ferramenta: texto(d.nome), argumentos: resumir(d.argumentos) })] };
        case 'resultado': {
            const nome = texto(d.nome);
            const passos = [...atual.passos];
            for (let i = passos.length - 1; i >= 0; i--) {
                const p = passos[i];
                if (p.tipo === 'ferramenta' && p.ferramenta === nome && p.resultado === undefined) {
                    const motivo = texto(d.motivo);
                    passos[i] = { ...p, resultado: d.permitida === false ? `negado${motivo ? `: ${motivo}` : ''}` : cortar(texto(d.texto)) || 'ok' };
                    return { ...atual, passos };
                }
            }
            // Resultado sem chamada correspondente (ferramenta ausente): ainda precisa aparecer.
            return { ...atual, passos: [...passos, proximo({ tipo: 'ferramenta', rodada, ferramenta: nome, resultado: `negado: ${texto(d.motivo) || 'ferramenta ausente'}` })] };
        }
        case 'fim': {
            const relato = texto(d.relato);
            const passos = [...atual.passos];
            const ultimo = passos[passos.length - 1];
            if (relato !== '') {
                if (ultimo?.tipo === 'pensamento' && ultimo.texto === relato) {
                    passos[passos.length - 1] = { ...ultimo, tipo: 'resposta' };
                } else {
                    passos.push(proximo({ tipo: 'resposta', rodada: numero(d.passos) || undefined, texto: relato }));
                }
            }
            const cota = typeof d.cota === 'object' && d.cota !== null ? (d.cota as Record<string, unknown>) : null;
            return {
                ...atual,
                passos,
                concluida: true,
                estado: texto(d.estado),
                tokens: { entrada: numero(d.tokens_entrada), saida: numero(d.tokens_saida) },
                custo: typeof d.custo === 'number' ? d.custo : undefined,
                cota: cota
                    ? { usados: numero(cota.usados), limite: numero(cota.limite), globalUsados: numero(cota.global_usados), globalLimite: numero(cota.global_limite) }
                    : atual.cota,
            };
        }
        default:
            return atual;
    }
}
