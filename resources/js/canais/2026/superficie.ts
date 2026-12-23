import type { Anexo, MensagemDeTarefa, Remetente } from '../tipos';

/**
 * As três superfícies da mesa de 2026.
 * - `chat`: o Mutirão, chat de equipe no monitor (canal "chat" e qualquer canal desconhecido).
 * - `celular`: o celular de plantão, deitado na mesa (canal "celular", "telefone" ou "mensageiro").
 * - `incidente` e `email`: o notebook ao lado, com o painel de alertas e o resumo do Correio.
 */
export type Superficie = 'chat' | 'celular' | 'incidente' | 'email';

export function superficieDe(m: Pick<MensagemDeTarefa, 'canal'>): Superficie {
    switch (m.canal) {
        case 'celular':
        case 'telefone':
        case 'mensageiro':
            return 'celular';
        case 'alerta':
            return 'incidente';
        case 'email':
        case 'memorando':
            return 'email';
        default:
            return 'chat';
    }
}

export function ehDoJogador(m: MensagemDeTarefa): boolean {
    return m.de.id === 'voce';
}

export function remetente(m: MensagemDeTarefa): Remetente | null {
    return m.de.id === 'voce' ? null : (m.de as Remetente);
}

/** Colega que é agente de IA: mostra o selo "agente", sem logotipo nem marca. */
export function ehAgente(m: MensagemDeTarefa): boolean {
    const r = remetente(m);
    return r !== null && (r.id === 'hello' || r.id.startsWith('agente') || /\bagente\b/i.test(r.papel));
}

/**
 * Convenção desta época para reações: uma resposta com `tom: 'reacao'` vira um botão de reação
 * (o `texto` é a chave do desenho: olhos, certo, fogo, cafe) e chama `onResponder` como qualquer resposta.
 */
export const TOM_DE_REACAO = 'reacao';

export function separarRespostas(m: MensagemDeTarefa) {
    const todas = m.respostas ?? [];
    return {
        reacoes: todas.filter((r) => r.tom === TOM_DE_REACAO),
        rapidas: todas.filter((r) => r.tom !== TOM_DE_REACAO),
    };
}

/** Convenção do celular: um anexo `arquivo` de áudio (.ogg, .m4a, .opus, .mp3) faz do corpo a transcrição. */
export function audioDe(m: MensagemDeTarefa): Extract<Anexo, { tipo: 'arquivo' }> | null {
    const a = (m.anexos ?? []).find((x) => x.tipo === 'arquivo' && /\.(ogg|m4a|opus|mp3)$/i.test(x.titulo));
    return (a as Extract<Anexo, { tipo: 'arquivo' }>) ?? null;
}

/** Nome do canal do Mutirão onde a conversa da tarefa acontece. */
export function nomeDoCanal(mensagens: MensagemDeTarefa[]): string {
    const tarefa = mensagens[0]?.tarefa ?? '';
    if (tarefa.startsWith('md')) return 'incidentes';
    if (tarefa === 'abertura') return 'boas-vindas';
    return 'time-produto';
}

/** A raiz do fio: a primeira demanda (ou urgência) sem etapa, que fica fixada no topo do canal. */
export function raizDoFio(chat: MensagemDeTarefa[]): MensagemDeTarefa | null {
    return chat.find((m) => m.etapa === null && (m.tipo === 'demanda' || m.tipo === 'urgencia')) ?? null;
}

/** Mensagens que entram no fio da raiz: as das etapas (o pedido que escala). */
export function noFio(m: MensagemDeTarefa): boolean {
    return m.etapa !== null;
}

/** Hora "HH:MM" da última mensagem, para o relógio da mesa. */
export function horaDaMesa(mensagens: MensagemDeTarefa[], padrao = '17:40'): string {
    for (let i = mensagens.length - 1; i >= 0; i--) {
        if (/^\d{2}:\d{2}$/.test(mensagens[i].hora)) return mensagens[i].hora;
    }
    return padrao;
}

export function iniciais(nome: string): string {
    const partes = nome.replace(/^(Profa?\.|Dr\.|Seu|Dona)\s+/i, '').split(/\s+/).filter(Boolean);
    if (partes.length === 0) return '?';
    if (/^\d+$/.test(partes[partes.length - 1]) && partes.length > 1) return partes[0][0].toUpperCase() + partes[partes.length - 1];
    return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
}
