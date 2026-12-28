import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import initSqlJs from 'sql.js';
import { PhpNode } from 'php-wasm/PhpNode';
import { describe, expect, it, vi } from 'vitest';

import { rodarC } from './c/corretor';
import { rodar } from './apoio';
import { rodarPhp } from './php/corretor';
import { MotorPhp } from './php/motor';
import type { PhpLike } from './php/motor';
import type { CasoDeTeste } from './tipos';

/**
 * O jogador joga, não assiste: nenhum código inicial (Normal, Fácil e Difícil, em cada etapa) pode passar em todos
 * os testes sem o jogador escrever nada. As fases de servidor têm o mesmo teste em tests/Feature/CodigoInicialTest.php.
 */
vi.setConfig({ testTimeout: 60_000 });

const raiz = resolve(__dirname, '../../..');
const ler = (caminho: string) => JSON.parse(readFileSync(resolve(raiz, caminho), 'utf8'));

interface Tarefa {
    id: string;
    code: string;
    etapas: Array<{ testes: Array<{ id: string; nome: string }> }>;
}
const fases = ler('docs/tarefas.v2.json') as Array<{ linguagem: string; tarefas: Tarefa[] }>;
const deLinguagem = (l: string) => fases.find((f) => f.linguagem === l)!.tarefas;

/** Normal e, quando o arquivo traz, cada etapa de Fácil e Difícil. */
function iniciais(t: Tarefa): Array<[string, string]> {
    const d = ler(`docs/dificuldade/${t.id}.json`) as { facil?: { codigo_inicial?: string[] }; dificil?: { codigo_inicial?: string[] } };
    const lista: Array<[string, string]> = [['normal', t.code]];
    (d.facil?.codigo_inicial ?? []).forEach((c, i) => lista.push([`facil etapa ${i + 1}`, c]));
    (d.dificil?.codigo_inicial ?? []).forEach((c, i) => lista.push([`dificil etapa ${i + 1}`, c]));
    return lista;
}
const casosDe = (t: Tarefa): CasoDeTeste[] => t.etapas.flatMap((e) => e.testes.map((x) => ({ id: x.id, nome: x.nome })));

describe('C: o código inicial não aprova sozinho', () => {
    for (const t of deLinguagem('C')) {
        it(t.id, () => {
            const aprovam = iniciais(t).filter(([, codigo]) => {
                const r = rodarC(codigo, casosDe(t));
                return r.falha === null && r.resultados.length > 0 && r.resultados.every((x) => x.passou);
            });
            expect(aprovam.map(([nome]) => nome)).toEqual([]);
        });
    }
});

describe('PHP: o código inicial não aprova sozinho', () => {
    const motor = new MotorPhp(async () => new PhpNode({ version: '8.3' }) as unknown as PhpLike);
    for (const t of deLinguagem('PHP')) {
        it(t.id, async () => {
            const SQL = await initSqlJs();
            const aprovam: string[] = [];
            for (const [nome, codigo] of iniciais(t)) {
                const r = await rodarPhp(codigo, casosDe(t), {}, { motor, SQL });
                if (r.falha === null && r.resultados.length > 0 && r.resultados.every((x) => x.passou)) aprovam.push(nome);
            }
            expect(aprovam).toEqual([]);
        });
    }
});

describe('JavaScript: o código inicial não aprova sozinho', () => {
    for (const t of deLinguagem('JavaScript')) {
        it(t.id, async () => {
            const aprovam: string[] = [];
            for (const [nome, codigo] of iniciais(t)) {
                const s = await rodar(t.id, codigo);
                if (s.erroDeCodigo === null && s.resultados.length > 0 && s.resultados.every((x) => x.passou)) aprovam.push(nome);
            }
            expect(aprovam).toEqual([]);
        });
    }
});
