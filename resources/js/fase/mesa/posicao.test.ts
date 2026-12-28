import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * O selo "Mesa · N" no celular não pode voltar ao topo: ali cobre "Sair" e o seletor de modo da IDE (B4).
 * Medido no navegador: com o selo logo acima de "Montar e executar", nenhum botão fica coberto em 360 × 640 nem em
 * 390 × 844 (aba Pedido). jsdom não calcula layout, então a regra é lida do CSS.
 */
function regraDoCelular(css: string): string {
    const inicio = css.indexOf('@media (max-width: 899px)');
    const regra = /\.mesa-aviso\s*\{([^}]*)\}/.exec(inicio < 0 ? '' : css.slice(inicio, inicio + 800));
    return regra ? regra[1] : '';
}

describe('posição do selo da mesa', () => {
    const css = readFileSync(resolve(__dirname, 'mesa.css'), 'utf8');
    const regra = regraDoCelular(css);

    it('no celular, o selo não fica no topo', () => {
        expect(regra).toMatch(/top:\s*auto/);
        expect(regra).not.toMatch(/top:\s*8px/);
    });

    it('no celular, o selo fica acima do rodapé de abas (120px de baixo)', () => {
        expect(regra).toMatch(/bottom:\s*120px/);
    });
});
