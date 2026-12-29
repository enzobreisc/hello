import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * O enunciado não pode prometer uma coisa e o corretor exigir outra. Cada texto abaixo é uma exigência real do corretor
 * (que precisa existir no arquivo de testes) e que o jogador só pode saber se o enunciado a disser.
 */
const raiz = resolve(__dirname, '../../..');
const ler = (caminho: string) => readFileSync(resolve(raiz, caminho), 'utf8');
const fases = JSON.parse(ler('docs/tarefas.v2.json')) as Array<{ tarefas: Array<{ id: string; enunciado: string }> }>;
const enunciado = (id: string) => fases.flatMap((f) => f.tarefas).find((t) => t.id === id)!.enunciado;

const contratos: Array<{ id: string; corretor: string; exigencias: string[] }> = [
    {
        id: 'php-3',
        corretor: 'resources/js/executores/php/testes/php3.ts',
        exigencias: ['<p>Preencha o nome e o recado.</p>', '<p>Página inexistente.</p>', '<p>Ninguém escreveu ainda.</p>'],
    },
    {
        id: 'php-5',
        corretor: 'resources/js/executores/php/testes/php5.ts',
        exigencias: ['cliente_id', "'Pedido NÚMERO: R$ TOTAL'"],
    },
    {
        id: 'js-5',
        corretor: 'app/Correcao/Navegador/casos/js-5.js',
        exigencias: ['{ lista }', 'separados por vírgula', 'Buscando...', 'Não foi possível buscar agora.'],
    },
    {
        id: 'sql-4',
        corretor: 'docs/testes/sql-4.md',
        exigencias: ['0 linhas', 'recusada', 'ROLLBACK', 'quantidade maior que o estoque', 'produto que não existe'],
    },
];

describe('enunciados dizem o que o corretor exige', () => {
    for (const { id, corretor, exigencias } of contratos) {
        it(`${id}: o enunciado cobre ${exigencias.length} exigências do corretor`, () => {
            const texto = enunciado(id);
            const fonte = ler(corretor);
            for (const e of exigencias) {
                // Mensagens literais precisam estar no corretor; as demais são palavras do contrato.
                if (e.startsWith('<p>') || e === 'Buscando...' || e === 'Não foi possível buscar agora.') expect(fonte, `${corretor} perdeu ${e}`).toContain(e);
                expect(texto, `o enunciado de ${id} não diz: ${e}`).toContain(e);
            }
        });
    }

    it('sql-4 fala só do que é testado: 20 compras em 5 conexões, sem sobra das 50 do protótipo', () => {
        const texto = enunciado('sql-4');
        expect(texto).toContain('20 compras');
        expect(texto).toContain('5 conexões');
        expect(texto).not.toMatch(/\b50 compras/);
    });
});
