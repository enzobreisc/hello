import type { MensagemDeTarefa } from '../tipos';
import type { ChaveDeReacao } from './desenhos';

/** O que as três superfícies recebem da mesa: estado local (reações, respostas) e ações. */
export interface Mesa {
    nomeDoJogador: string;
    reduzir: boolean;
    ativaId: string | null;
    lidas: ReadonlySet<string>;
    /** Mensagem que acabou de aparecer (depois do "digitando"): ganha a animação de chegada. */
    chegandoId: string | null;
    /** Mensagem escondida enquanto o remetente "digita". */
    digitandoId: string | null;
    reacoesDe(id: string): ReadonlySet<ChaveDeReacao>;
    respostaDe(id: string): string | null;
    abrir(id: string): void;
    reagir(m: MensagemDeTarefa, k: ChaveDeReacao): void;
    responder(m: MensagemDeTarefa, respostaId: string): void;
    abrirAnexo(m: MensagemDeTarefa, indice: number, botao: HTMLElement): void;
}
