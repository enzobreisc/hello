import type { MensagemDeTarefa } from '../tipos';
import type { Chegada } from './modelo';

/** O que cada superfície (chat, e-mail, quadro, celular) recebe da mesa. */
export interface Mesa {
    nome: string;
    ativaId: string | null;
    lidas: ReadonlySet<string>;
    /** Animação de chegada desta mensagem, só na primeira vez que ela aparece. */
    chegadaDe(id: string): Chegada | null;
    /** Mensagem que o remetente ainda está digitando (só no chat e no celular). */
    digitandoId: string | null;
    /** Id da resposta escolhida pelo jogador, se já respondeu. */
    respostaDe(m: MensagemDeTarefa): string | null;
    abrir(id: string): void;
    /** Ausente quando o jogo não aceita respostas: as respostas rápidas somem. */
    responder?: (m: MensagemDeTarefa, respostaId: string) => void;
}
