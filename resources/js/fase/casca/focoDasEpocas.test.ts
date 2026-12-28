import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const pasta = resolve(__dirname, '../../../../design/epocas');

function luz(hex: string): number {
    const h = hex.replace('#', '');
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string): number {
    const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
}

describe('anel de foco de cada época', () => {
    it.each(['1985.css', '1989.css', '2000.css', '2005.css', '2015.css', '2026.css'])('%s: o anel e o filete de contraste se distinguem (>= 3:1), em qualquer fundo um dos dois aparece', (arquivo: string) => {
        const css = readFileSync(resolve(pasta, arquivo), 'utf8');
        const foco = css.match(/--ep-foco:\s*(#[0-9a-f]{6})/i)?.[1];
        const contra = css.match(/--ep-foco-contra:\s*(#[0-9a-f]{6})/i)?.[1];
        expect(foco).toBeTruthy();
        expect(contra).toBeTruthy();
        expect(contraste(foco!, contra!)).toBeGreaterThanOrEqual(3);
    });
});
