import { describe, expect, it } from 'vitest';

import initSqlJs from 'sql.js';
import { PhpNode } from 'php-wasm/PhpNode';

import type { CasoDeTeste } from '../tipos';
import { rodarPhp } from './corretor';
import { MotorPhp } from './motor';
import type { PhpLike } from './motor';

interface Etapa {
    testes: Array<{ id: string; nome: string }>;
}
interface Tarefa {
    id: string;
    solucao: string;
    etapas: Etapa[];
}
const fases = Object.values(import.meta.glob('../../../../docs/tarefas.v2.json', { eager: true, import: 'default' }))[0] as Array<{ fase: number; tarefas: Tarefa[] }>;
const tarefas = fases.find((f) => f.fase === 3)!.tarefas;
const dificuldade = import.meta.glob('../../../../docs/dificuldade/php-*.json', { eager: true, import: 'default' }) as Record<string, { facil: { solucao_comentada: string[] }; dificil: { restricoes: { php: Record<string, unknown> } } }>;
const dif = (id: string) => Object.entries(dificuldade).find(([k]) => k.endsWith(`/${id}.json`))![1];

const casosAte = (t: Tarefa, etapa: number): CasoDeTeste[] => t.etapas.slice(0, etapa).flatMap((e) => e.testes.map((x) => ({ id: x.id, nome: x.nome })));

let SQLp: ReturnType<typeof initSqlJs> | null = null;
const motor = new MotorPhp(async () => new PhpNode({ version: '8.3' }) as unknown as PhpLike);

describe('corretor de PHP: soluções de referência', () => {
    for (const t of tarefas) {
        it(`${t.id}: a solução passa todos os testes e cumpre o Difícil`, async () => {
            SQLp ??= initSqlJs();
            const SQL = await SQLp;
            const r = await rodarPhp(t.solucao, casosAte(t, 3), { restricoes: dif(t.id).dificil.restricoes.php }, { motor, SQL });
            const falhas = r.resultados.filter((x) => !x.passou).map((x) => `${x.id}: ${x.mensagem}`);
            expect(falhas).toEqual([]);
            expect(r.resultados.length).toBe(casosAte(t, 3).length);
        }, 60_000);

        it(`${t.id}: cada etapa da solução comentada passa os testes até a sua etapa`, async () => {
            SQLp ??= initSqlJs();
            const SQL = await SQLp;
            const comentada = dif(t.id).facil.solucao_comentada;
            for (let e = 1; e <= 3; e++) {
                const r = await rodarPhp(comentada[e - 1], casosAte(t, e), {}, { motor, SQL });
                const falhas = r.resultados.filter((x) => !x.passou).map((x) => `${x.id}: ${x.mensagem}`);
                expect(falhas, `${t.id} etapa ${e}`).toEqual([]);
            }
        }, 90_000);
    }
});
