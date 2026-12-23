import type { MensagemDeTarefa, Remetente } from "../tipos";

/**
 * Os três programas da tela de 2000, todos de nome inventado: o Carteiro (e-mail), o Psiu (mensageiro)
 * e a sala #agencia (bate-papo da rede do provedor).
 */
export type Janela = "email" | "psiu" | "irc";

/**
 * Como a mensagem entra na tela. `baixando`: o e-mail desce pelo modem; `psiu`: o mensageiro pisca;
 * `chacoalha`: o psiu urgente sacode a janela; `sala`: as linhas entram uma a uma; `fade` é a troca de
 * todas quando o jogador pede menos movimento.
 */
export type Chegada = "baixando" | "psiu" | "chacoalha" | "sala" | "fade";

export const SALA = "#agencia";

export function doJogador(
    de: MensagemDeTarefa["de"],
): de is { id: "voce"; nome: string } {
    return !("papel" in de);
}

export function remetente(de: MensagemDeTarefa["de"]): Remetente | null {
    return "papel" in de ? de : null;
}

/**
 * Escolhe o programa pelo `canal`. Mensageiro e conversa curta de outras épocas (chat, celular) caem no Psiu;
 * `irc` vai para a sala; o resto (memorando, bilhete, alerta...) chega como e-mail, que em 2000 era onde tudo caía.
 */
export function janelaDa(m: MensagemDeTarefa): Janela {
    if (m.canal === "irc") return "irc";
    if (m.canal === "mensageiro" || m.canal === "chat" || m.canal === "celular")
        return "psiu";
    return "email";
}

export function chegadaDa(
    m: MensagemDeTarefa,
    reduzirMovimento: boolean,
): Chegada {
    if (reduzirMovimento) return "fade";
    const j = janelaDa(m);
    if (j === "irc") return "sala";
    if (j === "psiu")
        return m.urgencia === "alta" || m.tipo === "urgencia"
            ? "chacoalha"
            : "psiu";
    return "baixando";
}

/** Mensagem que pede pressa: prioridade alta no Carteiro, nome em destaque na sala, psiu que sacode. */
export function urgente(m: MensagemDeTarefa): boolean {
    return m.urgencia === "alta" || m.tipo === "urgencia";
}

/**
 * A conversa a que a mensagem pertence. E-mail é um por um; no Psiu, uma conversa por contato;
 * na sala, uma só. A fala do jogador entra na conversa da última mensagem de outra pessoa no mesmo programa.
 */
export function conversaDa(
    m: MensagemDeTarefa,
    mensagens: readonly MensagemDeTarefa[],
): string {
    const j = janelaDa(m);
    if (j === "irc") return `irc:${SALA}`;
    if (j === "email") return `email:${m.id}`;
    if (!doJogador(m.de)) return `psiu:${m.de.id}`;
    const i = mensagens.findIndex((x) => x.id === m.id);
    for (let k = i - 1; k >= 0; k--) {
        const antes = mensagens[k];
        if (!doJogador(antes.de) && janelaDa(antes) === "psiu")
            return `psiu:${antes.de.id}`;
    }
    return "psiu:voce";
}

/** As mensagens da mesma conversa, em ordem de chegada. */
export function daConversa(
    chave: string,
    mensagens: readonly MensagemDeTarefa[],
): MensagemDeTarefa[] {
    return mensagens.filter((m) => conversaDa(m, mensagens) === chave);
}

/** A mensagem já foi respondida: depois dela veio uma fala do jogador com o texto de uma das respostas prontas. */
export function respondida(
    m: MensagemDeTarefa,
    mensagens: readonly MensagemDeTarefa[],
): string | null {
    if (!m.respostas?.length) return null;
    const i = mensagens.findIndex((x) => x.id === m.id);
    for (const depois of mensagens.slice(i + 1)) {
        if (!doJogador(depois.de)) continue;
        const r = m.respostas.find(
            (r) => r.texto.trim() === depois.corpo.trim(),
        );
        if (r) return r.id;
    }
    return null;
}

export function selo(
    m: MensagemDeTarefa,
    lidas: ReadonlySet<string>,
): "novo" | "lido" | "seu" {
    if (doJogador(m.de)) return "seu";
    return lidas.has(m.id) ? "lido" : "novo";
}

/** Nome do programa, para rótulos e leitores de tela. */
export const NOME_DA_JANELA: Record<Janela, string> = {
    email: "E-mail",
    psiu: "Psiu",
    irc: "Sala #agencia",
};

/** Apelido na sala: minúsculo, sem acento nem título, como se digitava no /nick. */
export function apelido(nome: string): string {
    return (
        nome
            .normalize("NFD")
            .replace(/[̀-ͯ]/g, "")
            .replace(/^(dr|dra|sr|sra|seu|dona|profa?)\.?\s+/i, "")
            .split(/\s+/)[0]
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, "") || "visitante"
    );
}

/** Só a hora ("01:03"), ou o dia ("seg, 14 de agosto") quando a mensagem abre um dia novo. */
export function horaCurta(hora: string): string {
    return hora.split("·").pop()!.trim();
}

/** Hora e minuto da última mensagem com hora, para o relógio da parede e o da bandeja. */
export function relogio(
    mensagens: readonly MensagemDeTarefa[],
): { h: number; min: number } | null {
    for (const m of [...mensagens].reverse()) {
        const achado = /(\d{1,2}):(\d{2})/.exec(m.hora);
        if (achado) return { h: Number(achado[1]), min: Number(achado[2]) };
    }
    return null;
}
