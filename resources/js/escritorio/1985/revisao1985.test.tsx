import { readFileSync } from 'node:fs';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Cenario1985, Dev1985 } from './Arte1985';

afterEach(cleanup);

const css = readFileSync('resources/js/escritorio/1985/escritorio1985.css', 'utf8');

const estados = ['jan', 'mar', 'dez'] as const;
const desenhar = (e: (typeof estados)[number]) =>
    render(
        <svg>
            <Cenario1985 epoca={e} feitas={e === 'dez' ? 5 : 2} />
            <Dev1985 />
        </svg>,
    ).container;

// Revisão visual e de acessibilidade do 1985 (docs/v2/telas/1985/REVISAO.md).
describe('1985: revisão da arte', () => {
    it.each(estados)('o Hello aparece na tela do XT no estado %s (é onde o Passeio abre)', (e) => {
        const rotulos = [...desenhar(e).querySelectorAll('text')].filter((t) => t.textContent === 'Hello');
        expect(rotulos).toHaveLength(1);
        // Dentro da área do objeto do Passeio (docs/escritorios/1985.json: x 786, y 388, 56 x 46).
        const x = Number(rotulos[0].getAttribute('x'));
        const y = Number(rotulos[0].getAttribute('y'));
        expect(x).toBeGreaterThanOrEqual(786);
        expect(x).toBeLessThanOrEqual(842);
        expect(y).toBeGreaterThanOrEqual(388);
        expect(y).toBeLessThanOrEqual(434);
    });

    it.each(estados)('nenhum texto da cena tem menos de 13 px (%s)', (e) => {
        for (const t of desenhar(e).querySelectorAll('text')) {
            expect(Number(t.getAttribute('font-size')), t.textContent ?? '').toBeGreaterThanOrEqual(13);
        }
    });

    it('a última linha do formulário contínuo termina antes dos furos de trator', () => {
        const linha = [...desenhar('dez').querySelectorAll('text')].find((t) => t.textContent === 'ROCK IN RIO 85')!;
        // Os furos da direita ficam em x 1006 (raio 2,2): o texto precisa acabar antes.
        expect(Number(linha.getAttribute('x')) + Number(linha.getAttribute('textLength'))).toBeLessThanOrEqual(1002);
    });
});

describe('1985: rótulos dos objetos', () => {
    it('o rótulo da impressora desce para não cobrir a plaquinha do Aristides', () => {
        expect(css).toMatch(/obj-matricial'\] \.esc-pilula \{[^}]*bottom: 0/);
    });

    it('o rótulo da folha desce, para não esbarrar no do telefone', () => {
        expect(css).toMatch(/obj-folha'\] \.esc-pilula \{[^}]*bottom: 0/);
    });

    it('no celular o rótulo da folha desce e alinha à esquerda, para não sair do recorte', () => {
        expect(css).toMatch(/\[data-celular\] \.esc-obj\[data-objeto='obj-folha'\] \.esc-pilula \{[^}]*left: 0/);
    });
});
