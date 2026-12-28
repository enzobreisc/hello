import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * Contrato de camadas do diálogo: o balão de fala fica preso a quem fala e não pode cobrir as respostas.
 * (B2, celular 360 × 640: o balão tampava a primeira opção "Oi, Hello. Prazer.".) jsdom não calcula layout,
 * então a regra é lida do CSS.
 */
function zIndexDe(css: string, seletor: string): number {
    const bloco = new RegExp(`${seletor.replace(/\./g, '\\.')}\\s*\\{([^}]*)\\}`).exec(css);
    const z = bloco ? /z-index:\s*(\d+)/.exec(bloco[1]) : null;
    return z ? Number(z[1]) : Number.NaN;
}

describe('camadas do diálogo', () => {
    const css = readFileSync(resolve(__dirname, 'dialogo.css'), 'utf8');

    it('as respostas ficam acima do balão de fala', () => {
        const frente = zIndexDe(css, '.dialogo-frente');
        const balao = zIndexDe(css, '.dialogo-balao');
        expect(Number.isNaN(frente)).toBe(false);
        expect(Number.isNaN(balao)).toBe(false);
        expect(frente).toBeGreaterThan(balao);
    });
});
