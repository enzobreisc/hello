import { describe, expect, it, vi } from 'vitest';

import { executarNoWorker } from './anfitriao';
import type { WorkerLike } from './anfitriao';
import { rodar } from './apoio';

const testes = [{ id: 'a', nome: 'A' }, { id: 'b', nome: 'B' }];
const entrada = { codigo: '', casos: '', testes };

function falso() {
    const w: WorkerLike & { enviados: unknown[]; encerrado: boolean } = {
        enviados: [],
        encerrado: false,
        postMessage(m) {
            this.enviados.push(m);
        },
        terminate() {
            this.encerrado = true;
        },
        onmessage: null,
        onerror: null,
        onmessageerror: null,
    };
    return w;
}

function relogioManual() {
    let f: (() => void) | null = null;
    return { definir: (fn: () => void) => ((f = fn), 1), limpar: () => (f = null), disparar: () => f?.() };
}

describe('anfitrião do Worker', () => {
    it('ignora mensagem sem a senha da execução (um postMessage forjado)', async () => {
        const w = falso();
        const r = relogioManual();
        const p = executarNoWorker(entrada, { criarWorker: () => w, temporizador: r, senha: () => 'certa' });
        const falsa = { n: 'errada', tipo: 'fim', saida: { resultados: [{ id: 'a', passou: true }, { id: 'b', passou: true }] } };
        w.onmessage?.({ data: falsa });
        w.onmessage?.({ data: { n: 'certa', tipo: 'inicio', id: 'a' } });
        r.disparar();
        const s = await p;
        expect(s.resultados.every((x) => !x.passou)).toBe(true);
        expect(w.encerrado).toBe(true);
    });

    it('estourou o tempo: termina o Worker e culpa o teste em andamento', async () => {
        const w = falso();
        const r = relogioManual();
        const p = executarNoWorker(entrada, { criarWorker: () => w, temporizador: r, senha: () => 's' });
        w.onmessage?.({ data: { n: 's', tipo: 'inicio', id: 'a' } });
        w.onmessage?.({ data: { n: 's', tipo: 'teste', resultado: { id: 'a', nome: 'A', passou: true, mensagem: null }, saida: [] } });
        w.onmessage?.({ data: { n: 's', tipo: 'inicio', id: 'b' } });
        r.disparar();
        const s = await p;
        expect(s.interrompido).toBe(true);
        expect(s.resultados[0].passou).toBe(true);
        expect(s.resultados[1].mensagem).toMatch(/Tempo esgotado/);
        expect(w.encerrado).toBe(true);
    });

    it('erro no Worker (como falta de memória) vira falha com mensagem', async () => {
        const w = falso();
        const p = executarNoWorker(entrada, { criarWorker: () => w, temporizador: relogioManual(), senha: () => 's' });
        w.onerror?.({ message: 'out of memory' });
        const s = await p;
        expect(s.interrompido).toBe(true);
        expect(s.erroDeCodigo).toMatch(/interrompido/);
    });

    it('Worker que não abre vira falha, não exceção', async () => {
        const s = await executarNoWorker(entrada, { criarWorker: () => { throw new Error('sem worker'); } });
        expect(s.resultados.every((x) => !x.passou)).toBe(true);
    });

    it('usa o menor entre o tempo pedido e o do Difícil', async () => {
        const definir = vi.fn(() => 1);
        const w = falso();
        void executarNoWorker({ ...entrada, restricoes: { tempo_ms: 500 } }, { criarWorker: () => w, temporizador: { definir, limpar: () => {} }, senha: () => 's' });
        expect(definir).toHaveBeenCalledWith(expect.any(Function), 500);
    });
});

describe('os casos pegam soluções erradas', () => {
    it('debounce sem cancelar o timer anterior falha o teste da última chamada', async () => {
        const errado = 'function debounce(fn, ms) { return function (...a) { setTimeout(() => fn.apply(this, a), ms); }; }';
        const s = await rodar('js-1', errado);
        expect(s.resultados[0].passou).toBe(false);
    });

    it('debounce que usa setInterval quebra o desafio do Difícil', async () => {
        const s = await rodar('js-1', 'function debounce(fn, ms){ let id; function d(...a){ clearInterval(id); id = setInterval(() => { clearInterval(id); fn.apply(this, a); }, ms); } d.cancelar = () => clearInterval(id); d.agora = () => {}; return d; }', { funcoes_proibidas: ['setInterval'] });
        expect(s.desafio.find((x) => x.chave === 'funcoes_proibidas')?.passou).toBe(false);
    });
});
