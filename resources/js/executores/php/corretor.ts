import type { SqlJs } from 'sql.js';

import type { CasoDeTeste, LimitesDeExecucao, ResultadoDeExecucao, ResultadoDoTeste } from '../tipos';
import { LIMITES_PADRAO } from '../tipos';
import { BancoSql } from './banco';
import { Cliente, separarArquivos } from './cliente';
import type { Resp } from './cliente';
import type { MotorPhp } from './motor';
import { violacoesPhp } from './restricoes';
import { Reprovado } from './testes/apoio';
import { EXTRAS_PHP, SUITES_PHP } from './testes';

export interface OpcoesDoCorretorPhp {
    motor: MotorPhp;
    SQL: SqlJs;
    /** Chamado a cada teste que termina (o executor reinicia o relógio do worker). */
    aoTerminar?: (r: ResultadoDoTeste) => void;
}

const tarefaDe = (id: string) => id.replace(/-e\d+-t\d+$/, '');

/** Roda o PHP do jogador contra os testes pedidos. Nunca lança: tudo vira resultado. */
export async function rodarPhp(codigo: string, casos: CasoDeTeste[], limites: Partial<LimitesDeExecucao>, op: OpcoesDoCorretorPhp): Promise<ResultadoDeExecucao> {
    const inicio = performance.now();
    const lim = { ...LIMITES_PADRAO, ...limites };
    const arquivos = separarArquivos(codigo);
    const resultados: ResultadoDoTeste[] = [];
    const todas: Resp[] = [];
    let saida = '';

    for (const caso of casos) {
        const tarefa = tarefaDe(caso.id);
        const teste = SUITES_PHP[tarefa]?.find((t) => t.id === caso.id);
        let r: ResultadoDoTeste;
        if (!teste) {
            r = { id: caso.id, nome: caso.nome, passou: false, mensagem: 'Este teste não existe no corretor do navegador.' };
        } else {
            const banco = new BancoSql(op.SQL);
            const c = new Cliente(op.motor, arquivos, banco, EXTRAS_PHP[tarefa] ?? {});
            try {
                await teste.rodar({ c, banco, motor: op.motor });
                r = { id: caso.id, nome: caso.nome, passou: true, mensagem: null };
            } catch (e) {
                const msg = e instanceof Reprovado ? e.message : `Falha inesperada do corretor: ${(e as Error).message}`;
                r = { id: caso.id, nome: caso.nome, passou: false, mensagem: msg };
            }
            todas.push(...c.respostas);
            if (!saida && c.respostas.length > 0) saida = c.respostas[0].corpo.slice(0, 4096);
            banco.fechar();
        }
        resultados.push(r);
        op.aoTerminar?.(r);
    }

    const violacoes = violacoesPhp(codigo, lim.restricoes ?? {}, todas);
    if (violacoes.length > 0 && resultados.length > 0) {
        const ultimo = resultados[resultados.length - 1];
        resultados[resultados.length - 1] = { ...ultimo, passou: false, mensagem: `Desafio extra do Difícil não cumprido: ${violacoes.join('; ')}.` };
    }
    return { resultados, falha: null, saida, duracaoMs: performance.now() - inicio, violacoes };
}
