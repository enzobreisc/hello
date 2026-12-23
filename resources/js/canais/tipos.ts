import type { ComponentType } from 'react';

/** Épocas com canal próprio. As da versão 2 entram com o mesmo contrato: 1989 e 2000 já têm; 2015 vem depois. */
export type EraDoCanal = 1985 | 1989 | 2000 | 2005 | 2026;

export type TipoDeMensagem = 'demanda' | 'cobranca' | 'resposta' | 'elogio' | 'urgencia' | 'conversa';

export interface Remetente {
    id: string;
    nome: string;
    papel: string; // "chefe do CPD", "colega de baia", "cliente"
    cor: string; // #RRGGBB
}

export type Anexo =
    | { tipo: 'codigo'; titulo: string; linguagem: string; conteudo: string }
    | { tipo: 'log'; titulo: string; conteudo: string }
    | { tipo: 'tabela'; titulo: string; colunas: string[]; linhas: string[][] }
    | { tipo: 'imagem'; titulo: string; descricao: string; svg?: string }
    | { tipo: 'arquivo'; titulo: string; tamanho: string };

/** Uma mensagem recebida (ou enviada) na mesa do dev. */
export interface MensagemDeTarefa {
    id: string;
    tarefa: string; // "asm-1"
    etapa: 1 | 2 | 3 | null; // null: vale para a tarefa toda (abertura da conversa, resposta final)
    tipo: TipoDeMensagem;
    canal: string; // "memorando", "bilhete", "telefone", "fax", "bbs", "listagem", "email", "mensageiro", "irc", "chat", "celular", "alerta"
    de: Remetente | { id: 'voce'; nome: string };
    assunto?: string;
    corpo: string; // texto simples; **negrito**, `código` e quebras de linha
    anexos?: Anexo[];
    hora: string; // "09:12" ou "ter, 3 de maio"
    urgencia?: 'baixa' | 'normal' | 'alta';
    /** O que a mensagem pede, em uma frase: alimenta o enunciado. */
    pedido?: string;
    /** Respostas opcionais do jogador. Mudam só o tom da conversa. */
    respostas?: { id: string; texto: string; tom: string }[];
    /**
     * A mensagem que esta responde, pelo id. Na resposta do jogador (`de.id === 'voce'`) é a mensagem do remetente, e o
     * `id` dela é o da resposta escolhida. Na réplica do remetente é o id da resposta do jogador: ela só existe para quem a escolheu.
     */
    respondeA?: string;
}

/** O aviso curto de mensagem nova que cada época desenha (uma tira de formulário, um balão de janela, uma notificação). */
export interface NotificacaoProps {
    mensagem: MensagemDeTarefa;
    reduzirMovimento: boolean;
    onAbrir(id: string): void;
    onFechar?(): void;
}

export interface CanalProps {
    era: EraDoCanal;
    /** Conversa da tarefa atual, em ordem de chegada. */
    mensagens: MensagemDeTarefa[];
    /** Mensagem aberta agora. */
    ativaId: string | null;
    /** Mensagens já lidas. */
    lidas: ReadonlySet<string>;
    /** Id da mensagem que acabou de chegar (dispara animação e aviso). */
    novaId?: string | null;
    nomeDoJogador: string;
    reduzirMovimento: boolean;
    onAbrir(id: string): void;
    /** O que o jogador já respondeu (mensagem => resposta escolhida), vindo do servidor. O canal desenha as respostas na conversa. */
    respostas?: Readonly<Record<string, string>>;
    onResponder?(mensagemId: string, respostaId: string): void;
}

export type Canal = ComponentType<CanalProps>;
