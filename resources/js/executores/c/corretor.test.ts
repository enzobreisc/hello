import { describe, expect, it } from 'vitest';

import type { CasoDeTeste } from '../tipos';
import { rodarC } from './corretor';

const arquivos = import.meta.glob('../../../../docs/{tarefas.v2,dificuldade/c-*}.json', { eager: true, import: 'default' }) as Record<string, unknown>;
const pegar = (fim: string) => Object.entries(arquivos).find(([k]) => k.endsWith(fim))?.[1];
const v2 = pegar('tarefas.v2.json') as Array<{ linguagem: string; tarefas: Array<{ id: string; solucao: string; etapas: Array<{ n: number; testes: CasoDeTeste[] }> }> }>;
const tarefas = v2.filter((f) => f.linguagem === 'C').flatMap((f) => f.tarefas);
const dif = (id: string) => pegar(`dificuldade/${id}.json`) as { facil: { solucao_comentada: string[] }; dificil: { codigo_inicial: string[]; restricoes: { c: Record<string, unknown> } } };

describe('corretor de C: soluções de referência', () => {
    for (const t of tarefas) {
        it(`${t.id}: a solução passa todos os testes`, () => {
            const casos = t.etapas.flatMap((e) => e.testes);
            const r = rodarC(t.solucao, casos);
            expect(r.falha).toBeNull();
            expect(r.resultados.filter((x) => !x.passou).map((x) => `${x.id}: ${x.mensagem}`)).toEqual([]);
        });
        it(`${t.id}: a solução comentada de cada etapa passa os testes até aquela etapa`, () => {
            const solucoes = dif(t.id).facil.solucao_comentada;
            solucoes.forEach((codigo, i) => {
                const casos = t.etapas.slice(0, i + 1).flatMap((e) => e.testes);
                const r = rodarC(codigo, casos);
                expect(r.resultados.filter((x) => !x.passou).map((x) => `${x.id}: ${x.mensagem}`), `etapa ${i + 1}`).toEqual([]);
            });
        });
        it(`${t.id}: a solução cumpre o desafio extra do Difícil`, () => {
            const casos = t.etapas.flatMap((e) => e.testes);
            const r = rodarC(t.solucao, casos, { restricoes: { ...dif(t.id).dificil.restricoes.c, tempo_ms: undefined } }); // o relógio de 500 ms é medido no navegador, não sob a carga da suíte
            expect(r.resultados.filter((x) => !x.passou).map((x) => `${x.id}: ${x.mensagem}`)).toEqual([]);
        });
    }
});
