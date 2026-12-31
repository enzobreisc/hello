import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import j2015 from '../../../docs/escritorios/2015.json';
import j2026 from '../../../docs/escritorios/2026.json';

// Revisão visual de 2015 e 2026 (docs/v2/telas/<ano>/REVISAO.md): o que a olho nu se corrigiu fica travado aqui.
const artes = import.meta.glob<string>('./{2015,2026}/*.tsx', { query: '?raw', import: 'default', eager: true });

type Area = { x: number; y: number; w: number; h: number };
type Objeto = { id: string; area: Area };
const objeto = (j: { objetos: Objeto[] }, id: string) => j.objetos.find((o) => o.id === id)!.area;
const cruza = (a: Area, b: Area) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
// A pílula do rótulo fica a cavalo no topo da área e mede ~32 unidades de cena: duas pílulas na mesma coluna precisam de folga.
const FOLGA_DA_PILULA = 40;
const mesmaColuna = (a: Area, b: Area) => a.x < b.x + b.w && b.x < a.x + a.w;

describe.each([
    ['2015', j2015 as unknown as { objetos: Objeto[] }, 'obj-notebook', 'obj-chat'],
    ['2026', j2026 as unknown as { objetos: Objeto[] }, 'obj-notebook', 'obj-chat'],
])('%s: rótulos e alvos', (_ano, json, a, b) => {
    it(`as pílulas de ${a} e ${b} não se cobrem`, () => {
        const [A, B] = [objeto(json, a), objeto(json, b)];
        expect(mesmaColuna(A, B)).toBe(true);
        expect(Math.abs(A.y - B.y)).toBeGreaterThanOrEqual(FOLGA_DA_PILULA);
    });

    it('nenhuma área sai da cena', () => {
        for (const o of json.objetos) {
            expect(o.area.x, o.id).toBeGreaterThanOrEqual(0);
            expect(o.area.y, o.id).toBeGreaterThanOrEqual(0);
            expect(o.area.x + o.area.w, o.id).toBeLessThanOrEqual(1280);
            expect(o.area.y + o.area.h, o.id).toBeLessThanOrEqual(800);
        }
    });
});

describe('2015: a Carol não cobre a porta', () => {
    it('a área da Carol não cruza a da porta nem a do celular', () => {
        expect(cruza(objeto(j2015 as never, 'obj-carol'), objeto(j2015 as never, 'obj-porta'))).toBe(false);
        expect(cruza(objeto(j2015 as never, 'obj-carol'), objeto(j2015 as never, 'obj-celular'))).toBe(false);
    });

    it('o corpo e o cabelo dela (±52) ficam à esquerda da folha da porta, que começa em x=1136', () => {
        const arte = artes['./2015/Arte2015.tsx'];
        const x = Number(/<g transform="translate\((\d+) 775\)"><rect x="-26" y="-98"/.exec(arte)?.[1]);
        expect(x).toBeGreaterThan(0);
        // Folga de até 30 unidades: o cabelo encosta na moldura, mas a folha, o cadeado e o "5/5" ficam à vista.
        expect(x + 52).toBeLessThanOrEqual(1136 + 30);
    });
});

describe('texto da arte', () => {
    it('nenhum <text> da cena de 2015 ou 2026 desenha abaixo de 13 px (ESTILO.md)', () => {
        for (const [caminho, fonte] of Object.entries(artes)) {
            const pequenos = [...fonte.matchAll(/<text[^>]*fontSize="(\d+(?:\.\d+)?)"/g)].filter((m) => Number(m[1]) < 13);
            expect(pequenos.length, caminho).toBe(0);
        }
    });
});

describe('selo de som x selo "novo"', () => {
    it('todo seletor .esc-selo do sons.css leva [data-som]: .esc-selo é também o "novo" do painel Aqui perto', () => {
        const css = readFileSync('resources/js/escritorio/sons/sons.css', 'utf8');
        const seletores = css
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .split(/[{}]/)
            .filter((_, i) => i % 2 === 0)
            .flatMap((bloco) => bloco.split(','))
            .map((s) => s.trim())
            .filter((s) => /\.esc-selo(?![\w-])/.test(s));
        expect(seletores.length).toBeGreaterThan(0);
        for (const s of seletores) expect(s, s).toContain('[data-som]');
    });
});
