import type { CasosDoServidor } from './tarefa';
import type { ResultadoDeExecucao, SaidaDeExecucao } from './tipos';

export type LinguagemDoExecutor = 'c' | 'php';

/**
 * Roda C ou PHP num Web Worker (cada um carrega o seu motor sob demanda) e devolve na mesma forma do executor de
 * JavaScript, para a tela e o envio ao servidor não precisarem saber qual linguagem rodou.
 */
export async function executarNoNavegador(linguagem: LinguagemDoExecutor, codigo: string, casos: CasosDoServidor): Promise<SaidaDeExecucao> {
    const executor = linguagem === 'c' ? (await import('./c/executor')).criarExecutorC() : (await import('./php/executor')).criarExecutorPhp();
    const restricoes = casos.restricoes ? (casos.restricoes as Record<string, unknown>) : undefined;
    try {
        const r = await executor.rodar(codigo, casos.testes, { tempoMs: casos.tempo_ms, restricoes });
        return paraSaida(r, restricoes !== undefined);
    } finally {
        executor.encerrar();
    }
}

/** Da forma dos executores de C e PHP para a forma que a tela já conhece. */
export function paraSaida(r: ResultadoDeExecucao, comDesafio: boolean): SaidaDeExecucao {
    const violacoes = r.violacoes ?? [];
    return {
        resultados: r.resultados,
        desafio: !comDesafio ? [] : violacoes.length > 0 ? violacoes.map((v, i) => ({ chave: `restricao-${i + 1}`, descricao: v.slice(0, 200), passou: false, mensagem: null })) : [{ chave: 'desafio', descricao: 'Desafio extra do Difícil', passou: true, mensagem: null }],
        saida: r.saida === '' ? [] : r.saida.replace(/\n$/, '').split('\n').slice(0, 60).map((l) => l.slice(0, 240)),
        erroDeCodigo: r.falha && (r.falha.tipo === 'compilacao' || r.falha.tipo === 'indisponivel') ? r.falha.mensagem.slice(0, 300) : null,
        duracaoMs: r.duracaoMs,
        interrompido: r.falha?.tipo === 'tempo',
        indisponivel: r.falha?.tipo === 'indisponivel' ? r.falha.mensagem.slice(0, 300) : null,
    };
}
