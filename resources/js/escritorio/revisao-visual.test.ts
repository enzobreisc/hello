import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import dois000 from '../../../docs/escritorios/2000.json';
import dois005 from '../../../docs/escritorios/2005.json';
import cena2000 from '../../../docs/v2/telas/2000/cena.svg?raw';
import cena2005 from '../../../docs/v2/telas/2005/cena.svg?raw';

/** Luminância relativa (WCAG) de #rrggbb. */
const luz = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
    const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
};
const corDoTexto = (svg: string, texto: string) => new RegExp(`fill="(#[0-9A-Fa-f]{6})"[^>]*>${texto.replace(/[()]/g, '\\$&')}`).exec(svg)?.[1];

describe('revisão visual de 2000 e 2005', () => {
    it('os textos da arte que tinham contraste baixo passam de 4,5:1 sobre o fundo em que estão', () => {
        const casos: [string, string, string, string][] = [
            [cena2005, 'ESTE LADO', '#C9A06A', 'caixa do LCD (2005)'],
            [cena2000, '(vazio)', '#6B4A32', 'prateleira vazia (2000)'],
            [cena2000, 'PIZZA', '#DDDDD6', 'caixa de pizza (2000)'],
            [cena2000, 'NEW!', '#FFD84A', 'estrela da camiseta do Tico (2000)'],
        ];
        for (const [svg, texto, fundo, onde] of casos) {
            const cor = corDoTexto(svg, texto);
            expect(cor, onde).toBeDefined();
            expect(contraste(cor!, fundo), onde).toBeGreaterThanOrEqual(4.5);
        }
    });

    it('a descrição da porta vale com ela trancada e aberta (o estado vem à parte, dito pelo leitor de tela)', () => {
        for (const d of [dois000, dois005]) {
            const porta = d.objetos.find((o) => o.tipo === 'porta')!;
            expect(porta.descricao).not.toMatch(/trancad|abert/i);
        }
    });

    it('o "novo" do Aqui perto desfaz o posicionamento absoluto do selo de som (mesma classe, em sons/sons.css)', () => {
        const css = readFileSync(new URL('./escritorio.css', import.meta.url), 'utf8');
        const regra = /\.esc-perto-item \.esc-selo \{([^}]*)\}/.exec(css)?.[1] ?? '';
        expect(regra).toMatch(/position:\s*static/);
        expect(regra).toMatch(/transform:\s*none/);
    });
});
