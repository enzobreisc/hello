import type { MensagemDeTarefa } from '../../canais/tipos';

/** Um pedaço da chegada (abertura ou ponte), com o canal de uma época só. */
export interface GrupoDeChegada {
    id: string;
    era: number;
    mensagens: MensagemDeTarefa[];
}

/** O que a página da fase recebe sobre a mesa do dev (prop `mesa`). Só o que já chegou: nada de etapa futura. */
export interface MesaDoServidor {
    nome: string | null;
    tarefas: Record<string, MensagemDeTarefa[]>;
    chegada: GrupoDeChegada[] | null;
    lidas: string[];
    respostas: Record<string, string>;
}
