/** Contratos entre o Laravel (props do Inertia e respostas JSON) e as páginas. */

export interface JogadorCompartilhado {
    id: number;
    nome: string | null;
    visitante: boolean;
}

export interface PropsCompartilhadas {
    jogador: JogadorCompartilhado | null;
    [chave: string]: unknown;
}

export interface TesteDaEtapa {
    id: string;
    nome: string;
}

/** Uma etapa da tarefa: só o que o jogador pode ver (nunca entrada ou saída esperada). */
export interface EtapaDoJogo {
    n: number;
    tipo: string;
    titulo: string;
    objetivo: string;
    testes: TesteDaEtapa[];
}

/** Tabela de resultado do SQL (e plano do EXPLAIN): `cols` e `lin` como no protótipo. */
export interface TabelaDeResultado {
    cols: { t: string }[];
    lin: { cs: { t: string }[] }[];
}

export interface AgenteDaFrota {
    n: string;
    b: string;
    s: string;
    c: string;
}

/** O estado de partida da tela (o "antes"): SQL e IA trazem; Assembly não. */
export interface TelaInicial {
    res?: TabelaDeResultado;
    msg?: string;
    hora?: string;
    tok?: string;
    acao?: string;
    mid?: string;
    tit?: string;
    ags?: AgenteDaFrota[];
}

/** Só o que o navegador pode ver: testes escondidos, solução e `fim` nunca chegam aqui. */
export interface TarefaDoJogo {
    id: string;
    fase: number;
    versao: number;
    nome: string;
    desc: string;
    historia: string;
    enunciado: string;
    /** Código inicial da tarefa. */
    code: string;
    /** Linha destacada, contando do zero; -1 = nenhuma. */
    hl: number;
    dt: string;
    db: string;
    de: string;
    etapas: EtapaDoJogo[];
    /** A quinta tarefa de cada fase é o desafio de fase. */
    chefe: boolean;
    tela: TelaInicial | null;
}

export interface FaseDoJogo {
    numero: number;
    ano: number;
    linguagem: string;
    arquivo: string;
    versao: number;
    tarefas: TarefaDoJogo[];
}

export interface PistaLiberada {
    nivel: number;
    rotulo: string;
    custo: number;
    texto: string;
}

export interface PistaProxima {
    nivel: number;
    rotulo: string;
    custo: number;
}

export interface ResumoDePistas {
    liberadas: PistaLiberada[];
    total: number;
    proxima: PistaProxima | null;
    tentativas: number;
    gasto: number;
}

export interface ProgressoDaTarefa {
    concluida: boolean;
    etapas: number;
    dicas: ResumoDePistas;
}

export interface ProgressoDoJogador {
    tarefas: Record<string, ProgressoDaTarefa>;
    concluida: boolean;
}

export interface ResultadoDeTeste {
    nome: string;
    passou: boolean;
    mensagem: string | null;
}

export interface ProximaEtapa {
    n: number;
    titulo: string;
    objetivo: string;
}

/** Um passo do agente de IA: pensamento, chamada de ferramenta ou resposta. */
export interface PassoDoAgente {
    n: number;
    /** Qual pedido ao modelo (1 a 6) gerou este item; vários itens podem ser da mesma rodada. */
    rodada?: number;
    tipo: 'pensamento' | 'ferramenta' | 'resposta';
    texto?: string;
    ferramenta?: string;
    argumentos?: string;
    resultado?: string;
    tokens?: number;
}

/** A execução do agente (fase 6): o que a tela mostra, também quando chega aos poucos. */
export interface ExecucaoDoAgente {
    passos: PassoDoAgente[];
    tokens?: { entrada: number; saida: number };
    /** Custo em dólares; 0 no plano gratuito. */
    custo?: number;
    /** Execução gravada (sem chave no servidor ou cota do dia esgotada). */
    gravada?: boolean;
    concluida?: boolean;
    /** Aviso do servidor sobre a gravação (`sem_chave`, `sem_cota`), em português. */
    aviso?: string;
    modelo?: string;
    passosMax?: number;
    /** Pedidos ao provedor que o jogador e todo mundo já gastaram hoje. */
    cota?: { usados: number; limite: number; globalUsados: number; globalLimite: number };
    /** `concluida`, `limite_de_passos`, `ferramenta_ausente` ou `erro`. */
    estado?: string;
}

/** Resultado do SQL: tabela do jogador, plano do EXPLAIN e a mensagem de tempo. */
export interface ExecucaoDeSql {
    res?: TabelaDeResultado;
    plano?: TabelaDeResultado;
    msg?: string;
}

export interface RespostaDaTentativa {
    tarefa: string;
    situacao: 'pendente' | 'aprovada' | 'reprovada' | 'erro' | string;
    concluida: boolean;
    etapas_total: number;
    etapas_concluidas: number;
    proxima_etapa: ProximaEtapa | null;
    fase_concluida: boolean;
    duracao_ms: number | null;
    resultados: ResultadoDeTeste[];
    /** Traço (Assembly), execução do agente (IA) ou tabela (SQL), conforme a fase. */
    exemplo: Record<string, unknown> | null;
}

export interface LimitesDaFase {
    tentativas_por_minuto: number;
}
