import { describe, expect, it, vi } from 'vitest';

import { ExecutorEmWorker } from './executorEmWorker';
import type { PedidoAoWorker, RespostaDoWorker, WorkerLike } from './executorEmWorker';
import { isolarWorker } from './isolar';

const casos = [
    { id: 'x-1-e1-t1', nome: 'um' },
    { id: 'x-1-e1-t2', nome: 'dois' },
];

function falso(aoPedido: (w: FalsoWorker, p: PedidoAoWorker) => void): () => FalsoWorker {
    return () => new FalsoWorker(aoPedido);
}
class FalsoWorker implements WorkerLike {
    onmessage: ((e: { data: RespostaDoWorker }) => void) | null = null;
    onerror: ((e: { message?: string }) => void) | null = null;
    terminado = false;
    constructor(private readonly aoPedido: (w: FalsoWorker, p: PedidoAoWorker) => void) {}
    postMessage(p: PedidoAoWorker) {
        this.aoPedido(this, p);
    }
    terminate() {
        this.terminado = true;
    }
    emitir(m: RespostaDoWorker) {
        this.onmessage?.({ data: m });
    }
}

describe('ExecutorEmWorker', () => {
    it('devolve o resultado do worker e o encerra', async () => {
        let w!: FalsoWorker;
        const ex = new ExecutorEmWorker(() => (w = falso((x) => x.emitir({ tipo: 'fim', resultado: { resultados: [], falha: null, saida: 'ok', duracaoMs: 1 } }))()), 'X');
        const r = await ex.rodar('', casos);
        expect(r.saida).toBe('ok');
        expect(w.terminado).toBe(true);
    });
    it('um worker que trava é encerrado com terminate e reprova o teste parado', async () => {
        vi.useFakeTimers();
        let w!: FalsoWorker;
        const ex = new ExecutorEmWorker(
            () =>
                (w = falso((x) => {
                    x.emitir({ tipo: 'pronto' });
                    x.emitir({ tipo: 'teste', resultado: { id: casos[0].id, nome: 'um', passou: true, mensagem: null } });
                    // o segundo teste nunca termina
                })()),
            'X',
        );
        const p = ex.rodar('', casos, { tempoMs: 2000 });
        await vi.advanceTimersByTimeAsync(2100);
        const r = await p;
        vi.useRealTimers();
        expect(w.terminado).toBe(true);
        expect(r.falha?.tipo).toBe('tempo');
        expect(r.resultados.map((x) => x.passou)).toEqual([true, false]);
        expect(r.resultados[1].mensagem).toMatch(/Tempo esgotado/);
    });
    it('cada batida (requisição do PHP que terminou) recomeça o relógio: teste longo de muitas requisições não é morto, mas uma requisição presa é', async () => {
        vi.useFakeTimers();
        let w!: FalsoWorker;
        const ex = new ExecutorEmWorker(() => (w = falso((x) => x.emitir({ tipo: 'pronto' }))()), 'X');
        const p = ex.rodar('', casos, { tempoMs: 2000 });
        // 6 s de teste, mas uma requisição a cada 1,5 s: dentro do limite de cada uma.
        for (let i = 0; i < 4; i++) {
            await vi.advanceTimersByTimeAsync(1500);
            w.emitir({ tipo: 'batida' });
        }
        expect(w.terminado).toBe(false);
        // A próxima requisição nunca termina (laço infinito): 2 s depois o worker morre.
        await vi.advanceTimersByTimeAsync(2100);
        const r = await p;
        vi.useRealTimers();
        expect(w.terminado).toBe(true);
        expect(r.falha?.tipo).toBe('tempo');
    });
    it('worker que não cria vira falha de indisponibilidade', async () => {
        const ex = new ExecutorEmWorker(() => {
            throw new Error('sem Worker');
        }, 'X');
        const r = await ex.rodar('', casos);
        expect(r.falha?.tipo).toBe('indisponivel');
    });
});

describe('isolarWorker', () => {
    it('apaga rede e armazenamento do escopo', () => {
        const escopo: Record<string, unknown> = { fetch: () => 1, XMLHttpRequest: class {}, WebSocket: class {}, importScripts: () => 1, outra: 1 };
        const cortados = isolarWorker(escopo);
        expect(cortados).toContain('fetch');
        expect(escopo.fetch).toBeUndefined();
        expect(escopo.WebSocket).toBeUndefined();
        expect(escopo.outra).toBe(1);
    });
});
