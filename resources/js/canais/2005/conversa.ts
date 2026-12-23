/**
 * Regras puras do canal de 2005: em que programa cada mensagem aparece e o que se deduz da conversa
 * (cópia, citação, contatos, quem fala com quem). O contrato (../tipos.ts) não tem campo de cópia nem de
 * citação: os dois saem da própria conversa da tarefa.
 */
import type { MensagemDeTarefa, Remetente } from '../tipos';

/** Os três lugares onde algo chega em 2005: o cliente de e-mail, o mensageiro e o celular na mesa. */
export type Programa = 'correio' | 'papo' | 'celular';

export type Contato = Remetente;

export type Status = 'disponivel' | 'ocupado' | 'ausente' | 'offline';

export const NOME_DO_STATUS: Record<Status, string> = {
    disponivel: 'Disponível',
    ocupado: 'Ocupado',
    ausente: 'Ausente',
    offline: 'Desconectado',
};

export function ehDoJogador(m: MensagemDeTarefa): m is MensagemDeTarefa & { de: { id: 'voce'; nome: string } } {
    return m.de.id === 'voce';
}

export function remetente(m: MensagemDeTarefa): Remetente | null {
    return ehDoJogador(m) ? null : (m.de as Remetente);
}

/**
 * Programa de cada canal. Mensageiro, chat e alerta vão para o mensageiro (o alerta chama atenção);
 * celular e telefone vão para o aparelho da mesa; o resto (e-mail, memorando, bilhete) é e-mail.
 */
export function programaDe(m: MensagemDeTarefa): Programa {
    switch (m.canal) {
        case 'mensageiro':
        case 'chat':
        case 'alerta':
            return 'papo';
        case 'celular':
        case 'telefone':
            return 'celular';
        default:
            return 'correio';
    }
}

/** Mensagem que sacode a janela do mensageiro quando chega. */
export function chamaAtencao(m: MensagemDeTarefa): boolean {
    return programaDe(m) === 'papo' && !ehDoJogador(m) && (m.tipo === 'urgencia' || m.canal === 'alerta');
}

/** Primeiro nome, para "Marlene diz:". "Dona Marlene" vira "Marlene"; "Seu Arlindo", "Arlindo". */
export function apelido(nome: string): string {
    const partes = nome.trim().split(/\s+/);
    const tratamento = ['dona', 'seu', 'sr.', 'sra.', 'dr.', 'dra.', 'profa.', 'prof.'];
    if (partes.length > 1 && tratamento.includes(partes[0].toLowerCase())) {
        return partes[1];
    }
    return partes[0];
}

const semRe = (assunto = '') => assunto.replace(/^((re|res|enc|fw|fwd):\s*)+/i, '').trim().toLowerCase();

/** Cópia (cc) de um e-mail: as outras pessoas que já escreveram na conversa até ele, sem o remetente. Até três. */
export function copiaDe(m: MensagemDeTarefa, mensagens: MensagemDeTarefa[]): Remetente[] {
    const de = remetente(m);
    const vistos = new Map<string, Remetente>();
    // Só quem já tinha aparecido até este e-mail: ninguém é copiado antes de entrar na conversa.
    const ate = mensagens.findIndex((x) => x.id === m.id);
    for (const outra of ate >= 0 ? mensagens.slice(0, ate + 1) : mensagens) {
        const r = remetente(outra);
        if (r && r.id !== de?.id && !vistos.has(r.id)) {
            vistos.set(r.id, r);
        }
    }
    return [...vistos.values()].slice(0, 3);
}

/**
 * O e-mail anterior do mesmo assunto, para citar no fim ("Em 08:47, Dona Marlene escreveu:").
 * Só quando o corpo não traz a própria citação (linhas com ">").
 */
export function citacaoDe(m: MensagemDeTarefa, mensagens: MensagemDeTarefa[]): MensagemDeTarefa | null {
    if (programaDe(m) !== 'correio' || /^>/m.test(m.corpo)) {
        return null;
    }
    const i = mensagens.findIndex((x) => x.id === m.id);
    const alvo = semRe(m.assunto);
    for (let j = i - 1; j >= 0; j--) {
        const antes = mensagens[j];
        if (programaDe(antes) === 'correio' && semRe(antes.assunto) === alvo && alvo !== '') {
            return antes;
        }
    }
    return null;
}

/**
 * Quem conversa com quem no mensageiro. Cada mensagem recebida é da conversa do remetente; cada mensagem
 * do jogador é da conversa da última pessoa que escreveu antes dela.
 */
export function conversasDoPapo(mensagens: MensagemDeTarefa[]): Map<string, MensagemDeTarefa[]> {
    const conversas = new Map<string, MensagemDeTarefa[]>();
    let ultimo: string | null = null;
    for (const m of mensagens) {
        if (programaDe(m) !== 'papo') {
            continue;
        }
        const r = remetente(m);
        const dono: string | null = r ? r.id : ultimo;
        if (!dono) {
            continue;
        }
        ultimo = dono;
        conversas.set(dono, [...(conversas.get(dono) ?? []), m]);
    }
    return conversas;
}

/** Contatos do mensageiro: quem escreveu por ele, na ordem em que apareceu. */
export function contatosDoPapo(mensagens: MensagemDeTarefa[]): Contato[] {
    const contatos = new Map<string, Contato>();
    for (const m of mensagens) {
        const r = remetente(m);
        if (r && programaDe(m) === 'papo' && !contatos.has(r.id)) {
            contatos.set(r.id, r);
        }
    }
    return [...contatos.values()];
}

/** Status de cada contato: quem chamou atenção por último está ocupado, os demais disponíveis. */
export function statusDe(contato: Contato, mensagens: MensagemDeTarefa[]): Status {
    const ultima = [...mensagens].reverse().find((m) => remetente(m)?.id === contato.id);
    if (!ultima) {
        return 'offline';
    }
    if (ultima.urgencia === 'alta' && programaDe(ultima) === 'papo') {
        return 'ocupado';
    }
    if (programaDe(ultima) !== 'papo') {
        return 'ausente';
    }
    return 'disponivel';
}

/** Mensagem de status de cada contato (a frase ao lado do nome). Do elenco conhecido, ou o papel. */
const FRASES: Record<string, string> = {
    marlene: 'Cliente parado é dinheiro que vai embora',
    gustavo: 'em linux isso é um comando',
    rosa: 'fez backup hoje?',
    arlindo: 'Ferraz Atacado, desde 1979',
};

export function fraseDe(contato: Contato): string {
    return FRASES[contato.id] ?? contato.papel;
}

/** A hora mais recente da conversa no formato HH:MM, para o relógio da bandeja. */
export function horaDoRelogio(mensagens: MensagemDeTarefa[]): string | null {
    for (let i = mensagens.length - 1; i >= 0; i--) {
        if (/^\d{1,2}:\d{2}$/.test(mensagens[i].hora)) {
            return mensagens[i].hora;
        }
    }
    return null;
}
