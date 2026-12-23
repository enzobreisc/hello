import type { EraDoCanal, MensagemDeTarefa } from './tipos';

/** O ano de cada fase da versão 1 (e das da versão 2): o canal da fase é o da época dela. */
const ERA_DA_FASE: Record<number, number> = { 1: 1985, 2: 1989, 3: 2000, 4: 2005, 5: 2015, 6: 2026 };

export function eraDaFase(numero: number): number {
    return ERA_DA_FASE[numero] ?? 2026;
}

/** O nome entra no texto que o jogador lê: `{jogador}` e `{nome}` (os dois aparecem nos arquivos). */
export function preencherNome(texto: string, nome: string): string {
    return texto.replace(/\{(?:jogador|nome)\}/g, () => nome);
}

/** A mensagem com o nome do jogador no lugar. Só texto que o jogador lê; ids e anexos de código ficam como vieram. */
export function personalizar(m: MensagemDeTarefa, nome: string): MensagemDeTarefa {
    const p = (t: string) => preencherNome(t, nome);

    return {
        ...m,
        corpo: p(m.corpo),
        ...(m.assunto !== undefined && { assunto: p(m.assunto) }),
        ...(m.pedido !== undefined && { pedido: p(m.pedido) }),
        ...(m.respostas && { respostas: m.respostas.map((r) => ({ ...r, texto: p(r.texto) })) }),
    };
}

/**
 * Põe na conversa o que o jogador respondeu: logo depois da mensagem, uma mensagem dele cujo id é o da
 * resposta escolhida. O servidor guarda só o id; o texto vem da própria mensagem.
 */
export function comRespostasDoJogador(mensagens: readonly MensagemDeTarefa[], respostas: Readonly<Record<string, string>>, nomeDoJogador = 'Você'): MensagemDeTarefa[] {
    const saida: MensagemDeTarefa[] = [];
    for (const m of mensagens) {
        saida.push(m);
        const escolhida = respostas[m.id];
        const resposta = escolhida ? m.respostas?.find((r) => r.id === escolhida) : undefined;
        if (resposta && !mensagens.some((x) => x.id === resposta.id)) {
            saida.push({
                id: resposta.id,
                tarefa: m.tarefa,
                etapa: m.etapa,
                tipo: 'resposta',
                canal: m.canal,
                de: { id: 'voce', nome: nomeDoJogador },
                corpo: resposta.texto,
                hora: m.hora,
                respondeA: m.id,
            });
        }
    }
    return saida;
}

export function ehEraDoCanal(era: number): era is EraDoCanal {
    return era === 1985 || era === 1989 || era === 2000 || era === 2005 || era === 2015 || era === 2026;
}
