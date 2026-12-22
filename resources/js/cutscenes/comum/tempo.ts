/** Utilidades de tempo das cenas. Curvas iguais às de design/tokens.json > movimento. */

export const limitar = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

/** t²(3−2t): luz, céu e câmera. */
export const suave = (t: number) => {
    const x = limitar(t);
    return x * x * (3 - 2 * x);
};

/** Progresso 0..1 de `t` dentro da janela [a, b]. */
export const janela = (t: number, a: number, b: number) => limitar((t - a) / (b - a));

/** Progresso suavizado dentro da janela. */
export const janelaSuave = (t: number, a: number, b: number) => suave(janela(t, a, b));

export const misturar = (a: number, b: number, p: number) => a + (b - a) * p;

function hexParaRgb(hex: string): [number, number, number] {
    const h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** Mistura duas cores #RRGGBB. */
export function misturarCor(a: string, b: string, p: number): string {
    const [r1, g1, b1] = hexParaRgb(a);
    const [r2, g2, b2] = hexParaRgb(b);
    const q = limitar(p);
    const c = (x: number, y: number) => Math.round(misturar(x, y, q));
    return `rgb(${c(r1, r2)},${c(g1, g2)},${c(b1, b2)})`;
}

/** Gerador pseudoaleatório determinístico (mesma cena, mesmos pontos). */
export function semente(n: number) {
    let s = n >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

/** Texto digitado: quantos caracteres de `texto` aparecem no progresso p. */
export const digitado = (texto: string, p: number) => texto.slice(0, Math.floor(limitar(p) * texto.length));
