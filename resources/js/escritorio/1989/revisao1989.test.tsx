import { readFileSync } from 'node:fs';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Cenario1989, Dev1989 } from './Arte1989';

afterEach(cleanup);

const css = readFileSync('resources/js/escritorio/1989/escritorio1989.css', 'utf8');

const estados = ['jan', 'mar', 'dez'] as const;
const desenhar = (e: (typeof estados)[number]) =>
    render(
        <svg>
            <Cenario1989 epoca={e} feitas={e === 'dez' ? 5 : 2} />
            <Dev1989 />
        </svg>,
    ).container;

// Revisão visual e de acessibilidade do 1989 (docs/v2/telas/1989/REVISAO.md).
describe('1989: revisão da arte', () => {
    it.each(estados)('nenhum texto da cena tem menos de 13 px (%s)', (e) => {
        for (const t of desenhar(e).querySelectorAll('text')) {
            expect(Number(t.getAttribute('font-size')), t.textContent ?? '').toBeGreaterThanOrEqual(13);
        }
    });

    it.each(estados)('as datas do cartaz da eleição não encostam na urna (%s)', (e) => {
        const c = desenhar(e);
        const datas = [...c.querySelectorAll('text')].filter((t) => /turno/.test(t.textContent ?? ''));
        expect(datas).toHaveLength(2);
        // A aba branca da urna começa em y 176: a última linha precisa acabar bem acima (descendentes de 15 px ≈ 4 px).
        const aba = c.querySelector('rect[x="108"][y="176"][width="24"]');
        expect(aba).not.toBeNull();
        for (const d of datas) expect(Number(d.getAttribute('y')) + 5).toBeLessThanOrEqual(176);
    });

    it('o Hello da tela do PC é legível (13 px)', () => {
        const hello = [...desenhar('mar').querySelectorAll('text')].find((t) => t.textContent === 'Hello')!;
        expect(Number(hello.getAttribute('font-size'))).toBeGreaterThanOrEqual(13);
    });
});

describe('1989: rótulos dos objetos', () => {
    it('o rótulo do disquete desce para não cobrir a etiqueta "NÃO FORMATAR"', () => {
        expect(css).toMatch(/obj-disquete'\] \.esc-pilula \{[^}]*bottom: 0/);
    });

    it('o rótulo do telefone desce, para não cobrir a bandeja', () => {
        expect(css).toMatch(/obj-telefone'\] \.esc-pilula \{[^}]*bottom: 0/);
    });

    it('o rótulo do PC azul sobe um pouco para não tapar o Hello da tela', () => {
        expect(css).toMatch(/obj-pc'\] \.esc-pilula \{[^}]*translate\(-50%, -88%\)/);
    });
});
