/**
 * O nome no crachá de 2000 (docs/v2/telas/2000/LEIAME.md): a Kelly digita o nome do jogador errado de propósito
 * ("Ana" vira "ANNA"). A regra é só esta: só letras, a primeira palavra, em maiúsculas, e a primeira consoante depois
 * da primeira vogal sai dobrada (sem consoante assim, a última letra). Nada do nome vira marcação: o texto entra no SVG
 * como filho de `<text>`, e o React o escapa.
 */
const VOGAIS = 'AEIOUÁÀÂÃÉÊÍÓÔÕÚ';
const LARGURA_DO_CRACHA = 62;

export function nomeNoCracha(nome: string | undefined): string {
    const primeira = (nome ?? '').trim().split(/\s+/)[0] ?? '';
    const letras = Array.from(primeira.toLocaleUpperCase('pt-BR').replace(/[^\p{L}]/gu, '')).slice(0, 9);
    if (letras.length === 0) return 'DEVV';
    const vogal = letras.findIndex((l) => VOGAIS.includes(l));
    const consoante = vogal < 0 ? -1 : letras.findIndex((l, i) => i > vogal && !VOGAIS.includes(l));
    const dobrar = consoante >= 0 ? consoante : letras.length - 1;
    letras.splice(dobrar, 0, letras[dobrar]);
    return letras.join('');
}

/** Tamanho da letra (mono, 0,6 em de largura) para o nome caber no crachá: 17 até 6 letras, menor depois. */
export function tamanhoDoNomeNoCracha(nome: string): number {
    return Math.min(17, Math.floor(LARGURA_DO_CRACHA / (Math.max(nome.length, 1) * 0.6)));
}
