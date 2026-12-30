import { describe, expect, it } from 'vitest';

import { recorteQueSegue } from './camera';
import { caminhoMaisCurto, comprimento, construirGrafo, DURACAO_MAXIMA, DURACAO_MINIMA, duracaoDaCaminhada, pontosDoCaminho, posicaoNoCaminho, suavizar } from './grafo';
import { vizinhoNaDirecao } from './teclado';
import type { ObjetoDoEscritorio } from '../tipos';
import conteudo from '../../../../docs/escritorios/1985.json';

const g = construirGrafo(conteudo.waypoints, conteudo.ligacoes as [string, string][]);

describe('grafo de waypoints', () => {
    it('acha o caminho mais curto passando por todas as paradas, com as pontas', () => {
        expect(caminhoMaisCurto(g, 'w-dalva', 'w-porta')).toEqual(['w-dalva', 'w-naldo', 'w-bandeja', 'w-telefone', 'w-xt', 'w-matricial', 'w-porta']);
        expect(caminhoMaisCurto(g, 'w-porta', 'w-telefone')).toEqual(['w-porta', 'w-matricial', 'w-xt', 'w-telefone']);
        expect(caminhoMaisCurto(g, 'w-xt', 'w-xt')).toEqual(['w-xt']);
    });

    it('prefere o atalho quando o grafo tem dois caminhos', () => {
        const losango = construirGrafo(
            [
                { id: 'a', x: 0, y: 0 },
                { id: 'b', x: 100, y: 0 },
                { id: 'c', x: 100, y: 300 },
                { id: 'd', x: 200, y: 0 },
            ],
            [
                ['a', 'b'],
                ['b', 'd'],
                ['a', 'c'],
                ['c', 'd'],
            ],
        );
        expect(caminhoMaisCurto(losango, 'a', 'd')).toEqual(['a', 'b', 'd']);
    });

    it('sem caminho ou com ponto que não existe devolve vazio', () => {
        const solto = construirGrafo(
            [
                { id: 'a', x: 0, y: 0 },
                { id: 'b', x: 10, y: 0 },
            ],
            [],
        );
        expect(caminhoMaisCurto(solto, 'a', 'b')).toEqual([]);
        expect(caminhoMaisCurto(g, 'w-xt', 'w-fantasma')).toEqual([]);
        expect(caminhoMaisCurto(g, 'w-fantasma', 'w-xt')).toEqual([]);
    });

    it('a caminhada dura entre 300 e 800 ms, nunca mais', () => {
        expect(duracaoDaCaminhada(0)).toBe(0);
        expect(duracaoDaCaminhada(10)).toBe(DURACAO_MINIMA);
        expect(duracaoDaCaminhada(5000)).toBe(DURACAO_MAXIMA);
        // A maior caminhada de 1985 (de ponta a ponta) já fica abaixo do teto.
        expect(duracaoDaCaminhada(comprimento(pontosDoCaminho(g, caminhoMaisCurto(g, 'w-dalva', 'w-porta'))))).toBeLessThanOrEqual(DURACAO_MAXIMA);
        for (const w of conteudo.waypoints) {
            for (const v of conteudo.waypoints) {
                const d = duracaoDaCaminhada(comprimento(pontosDoCaminho(g, caminhoMaisCurto(g, w.id, v.id))));
                expect(d === 0 || (d >= DURACAO_MINIMA && d <= DURACAO_MAXIMA)).toBe(true);
            }
        }
    });

    it('a posição a t do caminho anda pelo chão, passa pelas paradas e termina no destino', () => {
        const pontos = pontosDoCaminho(g, ['w-telefone', 'w-xt', 'w-matricial']);
        expect(posicaoNoCaminho(pontos, 0)).toEqual({ x: 650, y: 784 });
        expect(posicaoNoCaminho(pontos, 1)).toEqual({ x: 950, y: 784 });
        const meio = posicaoNoCaminho(pontos, 0.5);
        expect(meio.x).toBeCloseTo(800, 5);
        expect(posicaoNoCaminho(pontos, 2)).toEqual({ x: 950, y: 784 });
        expect(suavizar(0)).toBe(0);
        expect(suavizar(1)).toBe(1);
        expect(suavizar(0.5)).toBeCloseTo(0.5);
        expect(suavizar(-3)).toBe(0);
    });

    it('o grafo de 1985 é conexo e todo objeto para num waypoint que existe', () => {
        for (const w of conteudo.waypoints) expect(caminhoMaisCurto(g, 'w-xt', w.id).length).toBeGreaterThan(0);
        for (const o of conteudo.objetos) expect(g.pontos.has(o.para)).toBe(true);
    });
});

describe('câmera do celular', () => {
    it('segue o dev e para nas bordas', () => {
        expect(recorteQueSegue(640, 1280, 560)).toBe(360);
        expect(recorteQueSegue(100, 1280, 560)).toBe(0);
        expect(recorteQueSegue(1200, 1280, 560)).toBe(720);
        expect(recorteQueSegue(300, 400, 560)).toBe(0);
    });
});

describe('teclado: vizinho na direção da seta', () => {
    const objetos = conteudo.objetos as unknown as ObjetoDoEscritorio[];

    it('vai para o objeto mais perto naquela direção', () => {
        expect(vizinhoNaDirecao(objetos, 'obj-telefone', 'direita')?.id).toBe('obj-xt');
        expect(vizinhoNaDirecao(objetos, 'obj-xt', 'esquerda')?.id).toBe('obj-telefone');
        expect(vizinhoNaDirecao(objetos, 'obj-estante', 'cima')?.id).toBe('obj-calendario');
        expect(vizinhoNaDirecao(objetos, 'obj-calendario', 'baixo')?.id).toBe('obj-estante');
    });

    it('sem vizinho na direção, ou sem objeto atual, não muda o foco', () => {
        expect(vizinhoNaDirecao(objetos, 'obj-porta', 'direita')).toBeNull();
        expect(vizinhoNaDirecao(objetos, null, 'direita')).toBeNull();
        expect(vizinhoNaDirecao(objetos, 'obj-fantasma', 'direita')).toBeNull();
    });

    it('de qualquer objeto dá para chegar a todos os outros só com as setas', () => {
        const alcancados = new Set<string>(['obj-xt']);
        let fila = ['obj-xt'];
        while (fila.length) {
            const atual = fila.shift()!;
            for (const d of ['esquerda', 'direita', 'cima', 'baixo'] as const) {
                const v = vizinhoNaDirecao(objetos, atual, d);
                if (v && !alcancados.has(v.id)) {
                    alcancados.add(v.id);
                    fila.push(v.id);
                }
            }
        }
        expect([...alcancados].sort()).toEqual(objetos.map((o) => o.id).sort());
    });
});
