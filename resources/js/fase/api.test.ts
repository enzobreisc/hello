import { afterEach, describe, expect, it, vi } from 'vitest';

import { FalhaDeApi, enviarTentativa, lerStream, pedirPista } from './api';
import type { BlocoDeStream } from './api';

function resposta(status: number, corpo: unknown, cabecalhos: Record<string, string> = {}) {
    return new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json', ...cabecalhos } });
}

afterEach(() => vi.restoreAllMocks());

describe('enviarTentativa', () => {
    it('manda código e chave, com o token do cookie, e devolve a correção', async () => {
        document.cookie = 'XSRF-TOKEN=abc%3D';
        const espiao = vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta(201, { situacao: 'aprovada', resultados: [] }));
        const r = await enviarTentativa('asm-1', 'MOV AX, 1', 'chave-1');
        expect(r.situacao).toBe('aprovada');
        const [url, init] = espiao.mock.calls[0];
        expect(url).toBe('/tarefas/asm-1/tentativas');
        expect(JSON.parse(String(init?.body))).toEqual({ codigo: 'MOV AX, 1', chave: 'chave-1' });
        expect((init?.headers as Record<string, string>)['X-XSRF-TOKEN']).toBe('abc=');
    });

    it.each([
        [503, 'indisponivel'],
        [429, 'limite'],
        [419, 'sessao'],
        [401, 'sessao'],
        [422, 'invalido'],
        [500, 'servidor'],
    ])('o status %i vira a falha %s', async (status, tipo) => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta(status, { mensagem: 'x' }, status === 429 ? { 'Retry-After': '12' } : {}));
        const erro = await enviarTentativa('asm-1', 'x', 'k').catch((e: unknown) => e);
        expect(erro).toBeInstanceOf(FalhaDeApi);
        expect((erro as FalhaDeApi).tipo).toBe(tipo);
        if (status === 429) expect((erro as FalhaDeApi).esperar).toBe(12);
    });

    it('rede caída vira falha de rede', async () => {
        vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('falhou'));
        await expect(enviarTentativa('asm-1', 'x', 'k')).rejects.toMatchObject({ tipo: 'rede' });
    });

    it('lê a resposta em streaming e entrega cada passo do agente', async () => {
        const linhas = [
            JSON.stringify({ tipo: 'passo', passo: { n: 1, tipo: 'ferramenta', ferramenta: 'ler' } }),
            JSON.stringify({ tipo: 'fim', resposta: { situacao: 'aprovada', resultados: [] } }),
        ].join('\n');
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(linhas, { status: 201, headers: { 'Content-Type': 'application/x-ndjson' } }));
        const passos: number[] = [];
        const r = await enviarTentativa('md-1', 'x', 'k', (p) => passos.push(p.n));
        expect(passos).toEqual([1]);
        expect(r.situacao).toBe('aprovada');
    });
});

describe('lerStream', () => {
    it('junta blocos cortados no meio e ignora linha quebrada', async () => {
        const partes = ['{"tipo":"passo","pa', 'sso":{"n":1}}\nlixo\n{"tipo":"fim","resposta":{}}'];
        const corpo = new ReadableStream<Uint8Array>({
            start(c) {
                partes.forEach((p) => c.enqueue(new TextEncoder().encode(p)));
                c.close();
            },
        });
        const blocos: BlocoDeStream[] = [];
        await lerStream(corpo, (b) => blocos.push(b));
        expect(blocos.map((b) => b.tipo)).toEqual(['passo', 'fim']);
    });
});

describe('pedirPista', () => {
    it('devolve o resumo atualizado', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta(201, { nivel: 1, dicas: { liberadas: [], total: 3, proxima: null, tentativas: 1, gasto: 10 } }));
        expect((await pedirPista('asm-1')).nivel).toBe(1);
    });
    it('recusa com a mensagem do servidor e o resumo atual', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta(409, { erro: 'tente_antes', mensagem: 'Envie mais uma tentativa antes de pedir esta pista.', dicas: { total: 3 } }));
        const erro = (await pedirPista('asm-1').catch((e: unknown) => e)) as FalhaDeApi;
        expect(erro.message).toContain('mais uma tentativa');
        expect(erro.dicas).toMatchObject({ total: 3 });
    });
});
