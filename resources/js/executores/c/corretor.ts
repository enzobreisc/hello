import type { CasoDeTeste, LimitesDeExecucao, ResultadoDeExecucao, ResultadoDoTeste } from '../tipos';
import { LIMITES_PADRAO, reprovarTodos } from '../tipos';
import { ErroDeCompilacao, FalhaC } from './erros';
import { MaquinaC } from './maquina';
import { violacoesDeTexto } from './restricoes';
import { Reprovado } from './testes/apoio';
import { SUITES_C } from './testes';

export interface OpcoesDoCorretor {
    /** Chamado a cada teste que termina (o executor reinicia o relógio do worker). */
    aoTerminar?: (r: ResultadoDoTeste) => void;
}

function tarefaDe(id: string): string {
    return id.replace(/-e\d+-t\d+$/, '');
}

/** Compila o C do jogador e roda os testes pedidos. Nunca lança: tudo vira resultado. */
export function rodarC(codigo: string, casos: CasoDeTeste[], limites: Partial<LimitesDeExecucao> = {}, op: OpcoesDoCorretor = {}): ResultadoDeExecucao {
    const inicio = performance.now();
    const lim = { ...LIMITES_PADRAO, ...limites };
    const restricoes = lim.restricoes ?? {};
    const tempoMs = Math.min(lim.tempoMs, Number(restricoes.tempo_ms) > 0 ? Number(restricoes.tempo_ms) : lim.tempoMs);

    let maq: MaquinaC;
    try {
        maq = MaquinaC.compilar(codigo, { memoriaMb: lim.memoriaMb, tempoMs });
    } catch (e) {
        if (e instanceof ErroDeCompilacao) {
            return reprovarTodos(casos, { tipo: 'compilacao', mensagem: `Não compilou: ${e.message}`, linha: e.linha }, '', performance.now() - inicio);
        }
        return reprovarTodos(casos, { tipo: 'compilacao', mensagem: `Não compilou: ${(e as Error).message}`, linha: null }, '', performance.now() - inicio);
    }

    const resultados: ResultadoDoTeste[] = [];
    let saida = '';
    let maxRealloc = 0;
    let maxMalloc = 0;
    for (const caso of casos) {
        const suite = SUITES_C[tarefaDe(caso.id)]?.find((t) => t.id === caso.id);
        let r: ResultadoDoTeste;
        if (!suite) {
            r = { id: caso.id, nome: caso.nome, passou: false, mensagem: 'Este teste não existe no corretor do navegador.' };
        } else {
            try {
                maq.reiniciar();
                suite.rodar(maq);
                maxRealloc = Math.max(maxRealloc, maq.rt.chamadas.realloc);
                maxMalloc = Math.max(maxMalloc, maq.rt.chamadas.malloc);
                r = { id: caso.id, nome: caso.nome, passou: true, mensagem: null };
            } catch (e) {
                let msg: string;
                if (e instanceof Reprovado || e instanceof FalhaC) msg = e.message;
                else if (e instanceof ErroDeCompilacao) msg = e.message;
                else msg = `Falha inesperada do corretor: ${(e as Error).message}`;
                if (e instanceof FalhaC && e.linha > 0) msg += ` (linha ${e.linha})`;
                r = { id: caso.id, nome: caso.nome, passou: false, mensagem: msg };
            }
            if (!saida) saida = maq.saida().slice(0, 4096);
        }
        resultados.push(r);
        op.aoTerminar?.(r);
    }

    // Desafio extra do Difícil: se não foi cumprido, o último teste reprova com a explicação.
    const violacoes = violacoesDeTexto(codigo, restricoes);
    const limiteRealloc = Number(restricoes.max_chamadas_realloc ?? 0);
    if (limiteRealloc > 0 && maxRealloc > limiteRealloc) violacoes.push(`${maxRealloc} chamadas a realloc; o limite é ${limiteRealloc}`);
    if (restricoes.max_chamadas_malloc !== undefined && maxMalloc > Number(restricoes.max_chamadas_malloc)) violacoes.push(`${maxMalloc} chamadas a malloc; o limite é ${restricoes.max_chamadas_malloc}`);
    if (violacoes.length > 0 && resultados.length > 0) {
        const ultimo = resultados[resultados.length - 1];
        resultados[resultados.length - 1] = { ...ultimo, passou: false, mensagem: `Desafio extra do Difícil não cumprido: ${violacoes.join('; ')}.` };
    }
    return { resultados, falha: null, saida, duracaoMs: performance.now() - inicio, violacoes };
}
