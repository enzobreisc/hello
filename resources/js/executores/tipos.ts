/** Tipos do executor de JavaScript que roda no navegador (fase 5, 2015). Ver docs/v2-navegador.md. */

/** Chaves de `restricoes.js` dos arquivos de dificuldade (modo Difícil). Zero significa "nenhum", não "padrão". */
export interface RestricoesJs {
    max_timers_simultaneos?: number;
    timers_pendentes_final?: number;
    timers_criados_pelo_jogador?: number;
    max_pedidos_por_url?: number;
    max_redesenhos_sem_mudanca?: number;
    ouvintes_finais?: number;
    max_fotos_simultaneas?: number;
    pedidos_com_termo_vazio?: number;
    max_tarefas_simultaneas?: number;
    max_linhas_codigo?: number;
    funcoes_proibidas?: string[];
    tempo_ms?: number;
}

export interface TesteDaTarefa {
    id: string;
    nome: string;
}

/** O que o executor recebe: o código do jogador, os casos (texto JS do servidor) e a lista de testes, na ordem. */
export interface EntradaDeExecucao {
    codigo: string;
    casos: string;
    testes: TesteDaTarefa[];
    restricoes?: RestricoesJs | null;
    /** Limite de tempo por teste, em milissegundos reais. O padrão é 2000. */
    tempoMs?: number;
}

export interface ResultadoDoTeste {
    id: string;
    nome: string;
    passou: boolean;
    mensagem: string | null;
}

export interface ResultadoDoDesafio {
    chave: string;
    descricao: string;
    passou: boolean;
    mensagem: string | null;
}

export interface SaidaDeExecucao {
    resultados: ResultadoDoTeste[];
    /** Só no modo Difícil: uma linha por restrição. Vazio nos outros modos. */
    desafio: ResultadoDoDesafio[];
    /** Linhas de console.log do jogador, limitadas. */
    saida: string[];
    /** Erro que impediu o código de rodar (sintaxe, palavra proibida, exceção no topo). */
    erroDeCodigo: string | null;
    /** Tempo real gasto, em ms. */
    duracaoMs: number;
    /** Verdadeiro quando o executor teve de ser encerrado (tempo ou travamento). */
    interrompido: boolean;
    /** Frase para o jogador quando o motor nem chegou a rodar (arquivo ausente, navegador sem suporte). Nada foi testado: a tela não envia a tentativa. */
    indisponivel?: string | null;
}

/** Mensagens trocadas entre a página e o Worker. Toda mensagem do Worker leva o `n` (senha da execução). */
export type MensagemParaOWorker = { tipo: 'rodar'; n: string; entrada: EntradaDeExecucao };

export type MensagemDoWorker =
    | { n: string; tipo: 'inicio'; id: string }
    | { n: string; tipo: 'teste'; resultado: ResultadoDoTeste; saida: string[] }
    | { n: string; tipo: 'fim'; saida: SaidaDeExecucao };

export const TEMPO_PADRAO_MS = 2000;
export const LIMITE_DE_LINHAS_DE_SAIDA = 60;
export const LIMITE_DE_CARACTERES_POR_LINHA = 240;
export const LIMITE_DE_MENSAGEM = 300;

/*
 * ── Contrato comum dos executores de C e PHP (versão 2) ─────────────────────────────────────────────
 * Cada linguagem tem um executor que roda dentro de um Web Worker, sem rede e sem acesso à página, com tempo e
 * memória limitados. O de JavaScript (acima) tem a sua forma própria (`executarNoWorker`); o de C e o de PHP
 * seguem a interface `Executor` abaixo e usam o mesmo `ResultadoDoTeste`.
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
    /** Modo Difícil: o que do desafio extra não foi cumprido (já reprovou o último teste). Vazio quando cumprido. */
    violacoes?: string[];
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
