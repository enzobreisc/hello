import type { MensagemDeTarefa, Remetente } from '../tipos';

/**
 * Onde a mensagem aparece na mesa de 2015. Três são abas do navegador (o chat do time, o e-mail e o quadro de
 * tarefas); a quarta é o celular deitado na mesa.
 */
export type Superficie = 'chat' | 'email' | 'quadro' | 'celular';

/** Como a mensagem entra. `fade` é a troca de todas quando o jogador pede menos movimento. */
export type Chegada = 'sobe' | 'entra' | 'cai' | 'vibra' | 'fade';

/** Colunas do quadro de tarefas, na ordem em que o cartão anda. */
export type Coluna = 'afazer' | 'fazendo' | 'revisao' | 'feito';

export const COLUNAS: { id: Coluna; nome: string }[] = [
    { id: 'afazer', nome: 'A fazer' },
    { id: 'fazendo', nome: 'Fazendo' },
    { id: 'revisao', nome: 'Em revisão' },
    { id: 'feito', nome: 'Feito' },
];

export function doJogador(de: MensagemDeTarefa['de']): de is { id: 'voce'; nome: string } {
    return !('papel' in de);
}

export function remetente(de: MensagemDeTarefa['de']): Remetente | null {
    return 'papel' in de ? de : null;
}

/**
 * Escolhe a superfície pelo `canal`. Canais de outras épocas caem no meio de 2015 que faz o mesmo papel:
 * memorando vira e-mail, telefone vira celular, alerta vira cartão no quadro; o resto vira chat.
 */
export function superficieDa(m: MensagemDeTarefa): Superficie {
    switch (m.canal) {
        case 'email':
        case 'memorando':
            return 'email';
        case 'quadro':
        case 'alerta':
            return 'quadro';
        case 'celular':
        case 'telefone':
            return 'celular';
        default:
            return 'chat';
    }
}

export function chegadaDa(superficie: Superficie, reduzirMovimento: boolean): Chegada {
    if (reduzirMovimento) return 'fade';
    if (superficie === 'celular') return 'vibra';
    if (superficie === 'quadro') return 'cai';
    if (superficie === 'email') return 'entra';
    return 'sobe';
}

/** Nome da aba (ou do aparelho), para rótulos e leitores de tela. */
export const NOME_DA_SUPERFICIE: Record<Superficie, string> = {
    chat: 'Prosa',
    email: 'Caixa',
    quadro: 'Mural',
    celular: 'Celular',
};

/** O canal do chat em que a conversa de cada tarefa acontece. */
const CANAL_DO_CHAT: Record<string, { nome: string; topico: string }> = {
    'js-1': { nome: 'busca', topico: 'A busca do site, que caiu na sexta' },
    'js-2': { nome: 'painel', topico: 'Painel do marketing e os relatórios' },
    'js-3': { nome: 'contatos', topico: 'Lista de prestadores e a API do parceiro' },
    'js-4': { nome: 'perfil', topico: 'Perfil do prestador e o botão hello' },
    'js-5': { nome: 'lancamento', topico: 'Busca de pessoas: lançamento às 18h' },
};

export function canalDoChat(mensagens: readonly MensagemDeTarefa[]): { nome: string; topico: string } {
    const tarefa = mensagens.find((m) => m.tarefa)?.tarefa ?? '';
    return CANAL_DO_CHAT[tarefa] ?? { nome: 'geral', topico: 'Avisos do time' };
}

/**
 * A mensagem já foi respondida: depois dela veio uma resposta do jogador. Vale `respondeA` (o que o servidor e
 * `comRespostasDoJogador` montam); sem ele, a resposta com o mesmo texto. Devolve o id da resposta escolhida.
 */
export function respondida(m: MensagemDeTarefa, mensagens: readonly MensagemDeTarefa[]): string | null {
    if (!m.respostas?.length) return null;
    const porId = mensagens.find((x) => doJogador(x.de) && x.respondeA === m.id && m.respostas!.some((r) => r.id === x.id));
    if (porId) return porId.id;
    const i = mensagens.findIndex((x) => x.id === m.id);
    for (const depois of mensagens.slice(i + 1)) {
        if (!doJogador(depois.de) || (depois.respondeA && depois.respondeA !== m.id)) continue;
        const r = m.respostas.find((r) => r.texto.trim() === depois.corpo.trim());
        if (r) return r.id;
    }
    return null;
}

export function selo(m: MensagemDeTarefa, lidas: ReadonlySet<string>): 'novo' | 'lido' | 'seu' {
    if (doJogador(m.de)) return 'seu';
    return lidas.has(m.id) ? 'lido' : 'novo';
}

/** A hora sem o dia: "seg, 29 de junho" fica como está; "09:12" também. */
export function horaCurta(hora: string): string {
    return hora.split('·').pop()?.trim() ?? hora;
}

/** O dia mais recente citado nas mensagens ("seg, 29 de junho"), para o cabeçalho do chat e o celular. */
export function diaDaConversa(mensagens: readonly MensagemDeTarefa[]): string | null {
    for (const m of [...mensagens].reverse()) {
        if (/,\s*\d{1,2} de /.test(m.hora)) return m.hora;
    }
    return null;
}

/** A última hora em formato de relógio ("17:58"), para o relógio da parede e o do celular. */
export function ultimaHora(mensagens: readonly MensagemDeTarefa[]): string | null {
    for (const m of [...mensagens].reverse()) {
        const h = /(\d{2}):(\d{2})/.exec(m.hora);
        if (h) return `${h[1]}:${h[2]}`;
    }
    return null;
}

export interface ItemDaLista {
    etapa: 1 | 2 | 3;
    pedido: string;
    feito: boolean;
}

/**
 * A lista de verificação do cartão: um item por etapa que já chegou, com o pedido dela. Uma etapa está feita
 * quando a seguinte chegou (o jogo só manda a próxima quando a anterior passa) ou quando a tarefa fechou.
 */
export function listaDoCartao(mensagens: readonly MensagemDeTarefa[]): ItemDaLista[] {
    // O fechamento é a mensagem sem etapa e sem pedido que chega depois da demanda.
    // O fechamento é a mensagem sem etapa que não responde a ninguém: réplica e P.S. (respondeA) não fecham a tarefa.
    const fechou = mensagens.some((m, i) => i > 0 && m.etapa === null && !m.pedido && !m.respondeA && !doJogador(m.de));
    const itens: ItemDaLista[] = [];
    for (const n of [1, 2, 3] as const) {
        const m = mensagens.find((x) => x.etapa === n && x.pedido && !doJogador(x.de));
        if (!m?.pedido) continue;
        const seguinte = mensagens.some((x) => x.etapa !== null && x.etapa > n && x.pedido && !doJogador(x.de));
        itens.push({ etapa: n, pedido: m.pedido, feito: fechou || seguinte });
    }
    return itens;
}

/** Em que coluna está o cartão da tarefa: anda conforme as etapas chegam e cai em "Feito" no fechamento. */
export function colunaDoCartao(mensagens: readonly MensagemDeTarefa[]): Coluna {
    const lista = listaDoCartao(mensagens);
    if (lista.length > 0 && lista.every((i) => i.feito)) return 'feito';
    if (lista.length === 3) return 'revisao';
    if (lista.length > 0) return 'fazendo';
    return 'afazer';
}

/** O pedido da vez: o da mensagem aberta, ou o último que chegou. Vai no bilhete colado no monitor. */
export function pedidoDaVez(mensagens: readonly MensagemDeTarefa[], ativa: MensagemDeTarefa | null): string | null {
    if (ativa?.pedido) return ativa.pedido;
    return [...mensagens].reverse().find((m) => m.pedido)?.pedido ?? null;
}

/** Iniciais para o avatar quadrado: "Seu Armando" vira "A", "Bia" vira "B". */
export function inicial(nome: string): string {
    const partes = nome.replace(/^(Seu|Dona|Sr\.|Profa\.)\s+/i, '').trim();
    return (partes[0] ?? '?').toUpperCase();
}
