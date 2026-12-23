import { afterEach, describe, expect, it, vi } from 'vitest';

import { FalhaDeApi } from './api';
import { fluxo, sse } from './apoioDeTestes';
import { abrirPartida, aplicarEvento, execucaoVazia, lerEventos } from './partida';
import type { EventoDePartida } from './partida';

async function eventosDe(pedacos: string[]): Promise<EventoDePartida[]> {
    const saida: EventoDePartida[] = [];
    await lerEventos(fluxo(pedacos), (e) => saida.push(e));
    return saida;
}

afterEach(() => vi.restoreAllMocks());

describe('lerEventos', () => {
    it('junta um evento cortado no meio, em qualquer ponto', async () => {
        const texto = sse('inicio', { origem: 'gravada' }) + sse('passo', { n: 1 });
        for (let corte = 1; corte < texto.length; corte += 7) {
            const eventos = await eventosDe([texto.slice(0, corte), texto.slice(corte)]);
            expect(eventos.map((e) => e.tipo)).toEqual(['inicio', 'passo']);
            expect(eventos[0].dados).toEqual({ origem: 'gravada' });
        }
    });

    it('aceita \\r\\n, data em mais de uma linha, comentário e acento partido entre pedaços', async () => {
        const bytes = new TextEncoder().encode('event: texto\r\ndata: {"texto":\r\ndata: "açúcar"}\r\n\r\n: comentario\n\n');
        const meio = bytes.indexOf(0xa7); // dentro do "ç"
        const corpo = new ReadableStream<Uint8Array>({
            start(c) {
                c.enqueue(bytes.slice(0, meio));
                c.enqueue(bytes.slice(meio));
                c.close();
            },
        });
        const saida: EventoDePartida[] = [];
        await lerEventos(corpo, (e) => saida.push(e));
        expect(saida).toEqual([{ tipo: 'texto', dados: { texto: 'açúcar' } }]);
    });

    it('descarta evento com JSON quebrado e segue com os próximos', async () => {
        const eventos = await eventosDe(['event: passo\ndata: {quebrado\n\n', sse('fim', { passos: 1 })]);
        expect(eventos.map((e) => e.tipo)).toEqual(['fim']);
    });

    it('entrega o último evento mesmo sem a linha em branco final', async () => {
        const eventos = await eventosDe(['event: fim\ndata: {"passos":2}']);
        expect(eventos).toEqual([{ tipo: 'fim', dados: { passos: 2 } }]);
    });
});

describe('aplicarEvento', () => {
    const rodar = (eventos: EventoDePartida[]) => eventos.reduce(aplicarEvento, execucaoVazia);
    const ev = (tipo: string, dados: Record<string, unknown>): EventoDePartida => ({ tipo, dados });

    it('monta passos, ferramentas com resultado, tokens, custo e cota', () => {
        const e = rodar([
            ev('inicio', { origem: 'ao_vivo', modelo: 'm', passos_max: 6 }),
            ev('passo', { n: 1 }),
            ev('texto', { n: 1, texto: 'Vou ler o arquivo.' }),
            ev('ferramenta', { n: 1, nome: 'ler_arquivo', argumentos: { caminho: 'src/auth/entrar.ts' } }),
            ev('resultado', { n: 1, nome: 'ler_arquivo', permitida: true, texto: '<<<DADO x>>> function entrar <<<FIM x>>>', motivo: null }),
            ev('passo', { n: 2 }),
            ev('texto', { n: 2, texto: 'Pronto.' }),
            ev('fim', { origem: 'ao_vivo', passos: 2, tokens_entrada: 800, tokens_saida: 200, estado: 'concluida', relato: 'Pronto.', custo: 0, cota: { usados: 2, limite: 24, global_usados: 5, global_limite: 100 } }),
        ]);
        expect(e.passos.map((p) => [p.tipo, p.rodada])).toEqual([['pensamento', 1], ['ferramenta', 1], ['resposta', 2]]);
        expect(e.passos[1]).toMatchObject({ ferramenta: 'ler_arquivo', argumentos: '{"caminho":"src/auth/entrar.ts"}' });
        expect(e.passos[1].resultado).toContain('function entrar');
        expect(new Set(e.passos.map((p) => p.n)).size).toBe(3);
        expect(e).toMatchObject({ concluida: true, gravada: false, modelo: 'm', passosMax: 6, tokens: { entrada: 800, saida: 200 }, custo: 0, estado: 'concluida' });
        expect(e.cota).toEqual({ usados: 2, limite: 24, globalUsados: 5, globalLimite: 100 });
    });

    it('guarda o aviso da gravação e marca a execução como gravada', () => {
        const e = rodar([ev('inicio', { origem: 'gravada', modelo: 'm', passos_max: 6 }), ev('aviso', { codigo: 'sem_chave', mensagem: 'Sem chave.' })]);
        expect(e).toMatchObject({ gravada: true, aviso: 'Sem chave.' });
    });

    it('mostra uma ferramenta negada, com o motivo, e uma ferramenta que não existe', () => {
        const e = rodar([
            ev('ferramenta', { n: 1, nome: 'ler_arquivo', argumentos: { caminho: '.env' } }),
            ev('resultado', { n: 1, nome: 'ler_arquivo', permitida: false, texto: 'Negado', motivo: 'fora da lista' }),
            ev('resultado', { n: 2, nome: 'terminal', permitida: false, texto: 'Negado', motivo: 'ferramenta ausente' }),
        ]);
        expect(e.passos[0].resultado).toBe('negado: fora da lista');
        expect(e.passos[1]).toMatchObject({ ferramenta: 'terminal', resultado: 'negado: ferramenta ausente' });
    });

    it('corta resultado muito longo e não repete o relato quando ele é o último texto', () => {
        const longo = 'x'.repeat(2000);
        const e = rodar([
            ev('ferramenta', { n: 1, nome: 'buscar', argumentos: [] }),
            ev('resultado', { n: 1, nome: 'buscar', permitida: true, texto: longo, motivo: null }),
            ev('fim', { passos: 1, tokens_entrada: 1, tokens_saida: 1, estado: 'concluida', relato: 'Fim.' }),
        ]);
        expect(e.passos[0].resultado!.length).toBeLessThan(400);
        expect(e.passos[0].argumentos).toBe('');
        expect(e.passos.at(-1)).toMatchObject({ tipo: 'resposta', texto: 'Fim.' });
    });
});

describe('abrirPartida', () => {
    const sinal = () => new AbortController().signal;

    it('faz POST com o token do cookie, pede event-stream e devolve o corpo', async () => {
        document.cookie = 'XSRF-TOKEN=tok%3D';
        const espiao = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(fluxo([sse('fim', {})]), { status: 200, headers: { 'Content-Type': 'text/event-stream' } }));
        const corpo = await abrirPartida({ pedido: 'corrija' }, sinal());
        expect(corpo).toBeInstanceOf(ReadableStream);
        const [url, init] = espiao.mock.calls[0];
        expect(url).toBe('/agentes/partida');
        expect(init?.method).toBe('POST');
        expect(JSON.parse(String(init?.body))).toEqual({ pedido: 'corrija' });
        expect(init?.headers as Record<string, string>).toMatchObject({ Accept: 'text/event-stream', 'X-XSRF-TOKEN': 'tok=' });
    });

    it.each([
        [401, 'sessao', /visitante/],
        [419, 'sessao', /expirou/],
        [429, 'limite', /12 s/],
        [422, 'invalido', /./],
        [500, 'servidor', /./],
    ])('o status %i vira a falha %s', async (status, tipo, mensagem) => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ message: 'x' }), { status, headers: { 'Content-Type': 'application/json', ...(status === 429 ? { 'Retry-After': '12' } : {}) } }));
        const erro = await abrirPartida({}, sinal()).catch((e: unknown) => e);
        expect(erro).toBeInstanceOf(FalhaDeApi);
        expect((erro as FalhaDeApi).tipo).toBe(tipo);
        expect((erro as FalhaDeApi).message).toMatch(mensagem);
        if (status === 429) expect((erro as FalhaDeApi).esperar).toBe(12);
    });

    it('rede caída vira falha de rede, e cancelar repassa o AbortError', async () => {
        vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('falhou'));
        await expect(abrirPartida({}, sinal())).rejects.toMatchObject({ tipo: 'rede' });

        const controle = new AbortController();
        controle.abort();
        vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new DOMException('abortado', 'AbortError'));
        await expect(abrirPartida({}, controle.signal)).rejects.toMatchObject({ name: 'AbortError' });
    });
});
