/** Utilidades de cor e de sorteio estável usadas pelos retratos. */

export const TINTA = '#101218';
export const PAPEL = '#F2F0E8';
export const AMBAR = '#FFB23E';
export const SUPERFICIE = '#1C1F28';
/** Contorno dos desenhos: profundidade por contorno, não por sombra (docs/identidade.md). */
export const CONTORNO = '#101218';

function canais(hex: string): [number, number, number] {
    const limpo = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (!limpo) {
        return [128, 128, 128];
    }
    const n = parseInt(limpo[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function paraHex([r, g, b]: [number, number, number]): string {
    const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

/** Mistura `a` com `b` (t = 0 dá `a`, t = 1 dá `b`). */
export function misturar(a: string, b: string, t: number): string {
    const x = canais(a);
    const y = canais(b);
    return paraHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}

export const escurecer = (cor: string, t: number) => misturar(cor, '#000000', t);
export const clarear = (cor: string, t: number) => misturar(cor, '#FFFFFF', t);

/** Normaliza `#rrggbb`; qualquer outra coisa vira âmbar, para nunca quebrar o desenho. */
export function corValida(cor: string | undefined): string {
    return cor && /^#[0-9a-f]{6}$/i.test(cor.trim()) ? cor.trim().toUpperCase() : AMBAR;
}

/** Hash estável (FNV-1a) para variar detalhes sem aleatoriedade entre renderizações. */
export function hash(texto: string): number {
    let h = 0x811c9dc5;
    for (let i = 0; i < texto.length; i++) {
        h ^= texto.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
}
