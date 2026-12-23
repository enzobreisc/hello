import { describe, expect, it, vi } from 'vitest';

import { casosDe, dificuldadeDe, referenciaDe, rodar, tarefaJs } from './apoio';

const IDS = ['js-1', 'js-2', 'js-3', 'js-4', 'js-5'];

function falhas(s: Awaited<ReturnType<typeof rodar>>): string[] {
    return s.resultados.filter((r) => !r.passou).map((r) => `${r.id}: ${r.mensagem}`);
}

// Com a suíte inteira rodando em paralelo, as soluções parciais de js-3 passam de 5 s: o tempo é só do teste, não do executor.
vi.setConfig({ testTimeout: 30_000 });

describe.each(IDS)('%s', (id) => {
    it('tem um caso para cada teste da tarefa', () => {
        const fonte = casosDe(id);
        for (const t of tarefaJs(id).testes) expect(fonte).toContain(`caso('${t.id}'`);
    });

    it('a solução de referência passa em todos os testes', async () => {
        const s = await rodar(id, referenciaDe(id));
        expect(falhas(s)).toEqual([]);
        expect(s.erroDeCodigo).toBeNull();
    });

    it('a solução comentada completa passa em todos os testes', async () => {
        const s = await rodar(id, dificuldadeDe(id).facil.solucao_comentada[2]);
        expect(falhas(s)).toEqual([]);
    });

    it('as soluções comentadas das etapas 1 e 2 passam nos testes dessas etapas', async () => {
        const { testes } = tarefaJs(id);
        const porEtapa = testes.map((t) => Number(/-e(\d)-/.exec(t.id)![1]));
        for (const etapa of [1, 2]) {
            const s = await rodar(id, dificuldadeDe(id).facil.solucao_comentada[etapa - 1]);
            const ruins = s.resultados.filter((r, i) => porEtapa[i] <= etapa && !r.passou).map((r) => `${r.id}: ${r.mensagem}`);
            expect(ruins).toEqual([]);
        }
    });

    it('o código inicial da tarefa não passa em tudo', async () => {
        const s = await rodar(id, tarefaJs(id).code);
        expect(s.resultados.some((r) => !r.passou)).toBe(true);
    });

    it('a solução comentada cumpre as restrições do Difícil', async () => {
        const d = dificuldadeDe(id);
        const s = await rodar(id, d.facil.solucao_comentada[2], d.dificil.restricoes.js);
        expect(s.desafio.filter((x) => !x.passou).map((x) => `${x.chave}: ${x.mensagem}`)).toEqual([]);
        expect(s.desafio.length).toBeGreaterThan(0);
    });
});
