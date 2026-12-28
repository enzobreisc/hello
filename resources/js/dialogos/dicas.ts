/**
 * Dicas de jargão por roteiro: uma frase simples para um termo que a fala usa antes de o jogador conhecer o assunto
 * (na abertura, o novato chega ao PC sem saber o que é CX). A chave é o id do roteiro. O termo casa como palavra
 * inteira e em maiúsculas, como aparece na fala: "CX" não casa dentro de "JCXZ".
 */
export const DICAS_DO_ROTEIRO: Readonly<Record<string, Readonly<Record<string, string>>>> = {
    abertura: {
        CX: 'CX é o contador: o registrador que guarda quantas vezes a repetição ainda vai rodar.',
        JCXZ: 'JCXZ pula para outro lugar do programa quando o contador (CX) chega a zero.',
    },
};

/** As dicas dos termos que aparecem no texto, sem repetir, na ordem em que aparecem. */
export function dicasDoTexto(texto: string, dicas: Readonly<Record<string, string>>): string[] {
    const achadas: Array<{ posicao: number; dica: string }> = [];
    for (const [termo, dica] of Object.entries(dicas)) {
        const posicao = new RegExp(`(?<![\\p{L}\\d])${termo}(?![\\p{L}\\d])`, 'u').exec(texto)?.index;
        if (posicao !== undefined) {
            achadas.push({ posicao, dica });
        }
    }
    return achadas.sort((a, b) => a.posicao - b.posicao).map((a) => a.dica);
}

/** As dicas do roteiro, ou nenhuma se ele não tem glossário. */
export function dicasDoRoteiro(roteiroId: string): Readonly<Record<string, string>> {
    return DICAS_DO_ROTEIRO[roteiroId] ?? {};
}
