/**
 * A luz do cenário pela hora do dia da cena (a hora da história, não a do relógio do jogador): madrugada azul,
 * manhã clara, meio-dia neutro, fim de tarde alaranjado, noite azul-escura. Devolve uma tinta e a força dela,
 * para uma camada por cima do cenário (mistura `soft-light`).
 */
export interface LuzDaHora {
    tinta: string;
    forca: number;
}

/** Pontos de referência: hora -> [r, g, b, força]. Entre eles, a cor anda em linha reta. */
const PONTOS: Array<[number, [number, number, number, number]]> = [
    [0, [24, 32, 86, 0.55]],
    [5, [52, 58, 120, 0.45]],
    [7, [255, 196, 140, 0.25]],
    [10, [255, 244, 220, 0.08]],
    [13, [255, 255, 255, 0]],
    [16, [255, 214, 150, 0.12]],
    [18, [255, 140, 70, 0.32]],
    [19.5, [120, 70, 140, 0.4]],
    [21, [30, 38, 96, 0.5]],
    [24, [24, 32, 86, 0.55]],
];

export function luzDaHora(hora: number): LuzDaHora {
    const h = ((hora % 24) + 24) % 24;
    let i = 0;
    while (i < PONTOS.length - 2 && PONTOS[i + 1][0] <= h) i++;
    const [h0, a] = PONTOS[i];
    const [h1, b] = PONTOS[i + 1];
    const t = h1 === h0 ? 0 : (h - h0) / (h1 - h0);
    const mix = (k: number) => a[k] + (b[k] - a[k]) * t;
    const [r, g, bl] = [0, 1, 2].map((k) => Math.round(mix(k)));

    return { tinta: `rgb(${r}, ${g}, ${bl})`, forca: Math.round(mix(3) * 100) / 100 };
}
