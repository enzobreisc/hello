/**
 * Contrato comum dos executores da versão 2 (C, PHP e JavaScript no navegador).
 *
 * Cada linguagem tem um executor que roda dentro de um Web Worker, sem rede e sem acesso à página, com tempo e
 * memória limitados. A tela só conhece esta interface: quem a implementa decide como compilar e como medir.
 */

/** Um teste pedido ao executor: o `id` e o `nome` vêm da tarefa (`etapas[].testes[]`). */
export interface CasoDeTeste {
    /** Ex.: `c-1-e2-t3`. O prefixo diz a tarefa; `eN`, a etapa. */
    id: string;
    nome: string;
}

/** Tetos de uma execução. O executor só pode apertá-los, nunca afrouxá-los. */
export interface LimitesDeExecucao {
    /** Tempo total de uma execução. Estourou: o worker é encerrado (`terminate`). Padrão: 2000. */
    tempoMs: number;
    /** Memória do programa do jogador, em MB. Padrão: 64. */
    memoriaMb: number;
    /**
     * Restrições do modo Difícil (`dificil.restricoes.<linguagem>`): `max_linhas_codigo`, `funcoes_proibidas`,
     * `blocos_vivos_final` etc. Ausente nos outros modos.
     */
    restricoes?: Record<string, unknown>;
}

export const LIMITES_PADRAO: LimitesDeExecucao = { tempoMs: 2000, memoriaMb: 64 };

/** O que aconteceu com um teste. `passou` é o que importa; `mensagem` explica a falha em português. */
export interface ResultadoDoTeste {
    id: string;
    nome: string;
    passou: boolean;
    mensagem: string | null;
}

/** Por que a execução inteira não chegou aos testes. */
export type FalhaDeExecucao =
    /** O código não compilou ou tem erro de sintaxe. */
    | { tipo: 'compilacao'; mensagem: string; linha: number | null }
    /** Passou de `tempoMs`: o worker foi encerrado. */
    | { tipo: 'tempo'; mensagem: string }
    /** Passou do limite de memória. */
    | { tipo: 'memoria'; mensagem: string }
    /** O executor não carregou (arquivo ausente, navegador sem suporte). */
    | { tipo: 'indisponivel'; mensagem: string };

export interface ResultadoDeExecucao {
    /** Um por caso pedido, na mesma ordem. Se `falha` existe, todos vêm reprovados com a mesma explicação. */
    resultados: ResultadoDoTeste[];
    falha: FalhaDeExecucao | null;
    /** O que o programa imprimiu no exemplo visível (saída padrão), cortado em 4 KB. */
    saida: string;
    duracaoMs: number;
}

export interface Executor {
    /** Compila e roda o código do jogador contra os casos. Nunca rejeita: qualquer problema vira `falha`. */
    rodar(codigo: string, casos: CasoDeTeste[], limites?: Partial<LimitesDeExecucao>): Promise<ResultadoDeExecucao>;
    /** Cancela uma execução em andamento e libera o worker. */
    encerrar(): void;
}

/** Resultado em que todos os casos reprovam pelo mesmo motivo (compilação, tempo, memória). */
export function reprovarTodos(casos: CasoDeTeste[], falha: FalhaDeExecucao, saida = '', duracaoMs = 0): ResultadoDeExecucao {
    return {
        resultados: casos.map((c) => ({ id: c.id, nome: c.nome, passou: false, mensagem: falha.mensagem })),
        falha,
        saida,
        duracaoMs,
    };
}
