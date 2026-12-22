/** Contratos entre o Laravel (props do Inertia) e as páginas. */

export interface JogadorCompartilhado {
    id: number;
    nome: string | null;
    visitante: boolean;
}

export interface PropsCompartilhadas {
    jogador: JogadorCompartilhado | null;
    [chave: string]: unknown;
}

/** Só o que o navegador pode ver: testes escondidos nunca chegam aqui. */
export interface TarefaDoJogo {
    id: string;
    fase: number;
    versao: number;
    nome: string;
    desc: string;
    code: string;
    hl: number;
    dt: string;
    db: string;
    de: string;
    fim: Record<string, unknown>;
}

export interface FaseDoJogo {
    numero: number;
    ano: number;
    linguagem: string;
    arquivo: string;
    versao: number;
    tarefas: TarefaDoJogo[];
}
