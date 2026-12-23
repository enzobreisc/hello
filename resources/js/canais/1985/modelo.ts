import type { MensagemDeTarefa, Remetente } from '../tipos';

/** O objeto de papel (ou o telefone) que representa a mensagem na mesa de 1985. */
export type Papel = 'memorando' | 'listagem' | 'bilhete' | 'telefone';

/** Como a mensagem entra na mesa. `fade` é a troca de todas quando o jogador pede menos movimento. */
export type Chegada = 'impressora' | 'cola' | 'toque' | 'fade';

export function doJogador(de: MensagemDeTarefa['de']): de is { id: 'voce'; nome: string } {
    return !('papel' in de);
}

export function remetente(de: MensagemDeTarefa['de']): Remetente | null {
    return 'papel' in de ? de : null;
}

/**
 * Escolhe o papel pelo `canal`. Canais de outras épocas (e-mail, chat...) viram memorando:
 * em 1985 tudo que não é bilhete nem ligação sai na impressora do CPD.
 */
export function papelDa(m: MensagemDeTarefa): Papel {
    if (m.canal === 'telefone') return 'telefone';
    if (m.canal === 'bilhete' || doJogador(m.de)) return 'bilhete';
    if (m.canal === 'listagem') return 'listagem';
    return 'memorando';
}

export function chegadaDo(papel: Papel, reduzirMovimento: boolean): Chegada {
    if (reduzirMovimento) return 'fade';
    if (papel === 'telefone') return 'toque';
    if (papel === 'bilhete') return 'cola';
    return 'impressora';
}

/** A mensagem já foi respondida: depois dela veio uma resposta do jogador (`respondeA` aponta para ela). Devolve o id da resposta. */
export function respondida(m: MensagemDeTarefa, mensagens: readonly MensagemDeTarefa[]): string | null {
    if (!m.respostas?.length) return null;
    const resposta = mensagens.find((x) => doJogador(x.de) && x.respondeA === m.id && m.respostas!.some((r) => r.id === x.id));
    return resposta?.id ?? null;
}

/** Nome curto do papel, para rótulos e leitores de tela. */
export const NOME_DO_PAPEL: Record<Papel, string> = {
    memorando: 'Memorando',
    listagem: 'Listagem',
    bilhete: 'Bilhete',
    telefone: 'Ligação',
};

export function selo(m: MensagemDeTarefa, lidas: ReadonlySet<string>): 'novo' | 'lido' | 'seu' {
    if (doJogador(m.de)) return 'seu';
    return lidas.has(m.id) ? 'lido' : 'novo';
}
