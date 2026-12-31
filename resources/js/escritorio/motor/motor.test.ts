import { describe, expect, it } from 'vitest';

import { coberturaDoTrecho, posicaoDaJanela, prenderNaJanela, recorteQueSegue, visaoDoCelular } from './camera';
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

describe('a câmera com alvos', () => {
    const porta = { de: 1136, ate: 1260, peso: 2 };

    it('sem alvo nem escolha, segue o dev e para nas bordas (como antes)', () => {
        expect(posicaoDaJanela(1280, 560, 640, { preferida: 'centro', margemDoDev: 110 })).toBe(360);
        expect(posicaoDaJanela(1280, 560, 100, { preferida: 'centro', margemDoDev: 110 })).toBe(0);
        expect(posicaoDaJanela(1280, 560, 1200, { preferida: 'centro', margemDoDev: 110 })).toBe(720);
        // O eixo y cola no chão.
        expect(posicaoDaJanela(800, 583, 780, { preferida: 'fim', margemDoDev: 20 })).toBe(217);
        // Janela maior que a cena: nada a seguir.
        expect(posicaoDaJanela(800, 900, 780, { preferida: 'fim', margemDoDev: 20 })).toBe(0);
    });

    it('puxa a porta para dentro da janela sem tirar o dev dela', () => {
        // Dev em 730 (2026): sozinho, a janela vai de 450 a 1010 e a porta (1136) fica de fora.
        const sozinho = posicaoDaJanela(1280, 560, 730, { preferida: 'centro', margemDoDev: 110 });
        expect(sozinho).toBe(450);
        const comPorta = posicaoDaJanela(1280, 560, 730, { preferida: 'centro', margemDoDev: 110, alvos: [porta] });
        expect(comPorta).toBeGreaterThan(sozinho);
        expect(730).toBeLessThanOrEqual(comPorta + 560 - 110); // o dev segue à vista, com folga
        expect(coberturaDoTrecho(porta, comPorta, 560)).toBeGreaterThan(coberturaDoTrecho(porta, sozinho, 560));
        // Dev já perto da porta: nada muda.
        expect(posicaoDaJanela(1280, 560, 1100, { preferida: 'centro', margemDoDev: 110, alvos: [porta] })).toBe(720);
    });

    it('o objeto escolhido (foco, seleção) vence o dev quando os dois não cabem juntos', () => {
        const estante = { de: 30, ate: 190 };
        const j = posicaoDaJanela(1280, 560, 1100, { preferida: 'centro', margemDoDev: 110, prioritario: estante });
        expect(j).toBe(30); // o menor passo que o mostra por inteiro
        // Já à vista (mais da metade): a câmera não pula.
        const quase = { de: 700, ate: 800 };
        expect(posicaoDaJanela(1280, 560, 1000, { preferida: 'centro', margemDoDev: 110, prioritario: quase })).toBe(720);
        // Maior que a janela: o meio dele no meio da janela.
        expect(posicaoDaJanela(1280, 400, 1100, { preferida: 'centro', margemDoDev: 110, prioritario: { de: 100, ate: 700 } })).toBe(200);
    });

    it('a visão do celular segue o dev em x, fica no chão em y e sobe para o que o jogador escolheu', () => {
        const cena = { largura: 1280, altura: 800 };
        const janela = { largura: 560, altura: 583 };
        const dev = { x: 730, y: 790 };
        const painel = { x: { de: 377, ate: 683, peso: 1 }, y: { de: 60, ate: 238, peso: 1 } };
        const chao = visaoDoCelular(cena, janela, dev, { x: [], y: [] });
        expect(chao.topo).toBe(217);
        const sobe = visaoDoCelular(cena, janela, dev, { x: [], y: [] }, { x: painel.x, y: painel.y });
        expect(sobe.topo).toBeLessThanOrEqual(60);
        // Em x o painel já está 76% à vista: a câmera não pula de lado.
        expect(sobe.esquerda).toBe(chao.esquerda);
    });
});

describe('o rótulo preso à janela', () => {
    const janela = { w: 390, h: 400 };
    const pilula = (left: number, top = 100) => ({ left, top, w: 160, h: 36 });
    const objeto = (left: number, top = 120) => ({ left, top, w: 80, h: 80 });

    it('não mexe no que já cabe', () => {
        expect(prenderNaJanela(pilula(100), objeto(140), janela)).toEqual({ dx: 0, dy: 0, fora: false });
    });

    it('empurra para dentro o que sai pela esquerda, pela direita, por cima e por baixo', () => {
        expect(prenderNaJanela(pilula(-60), objeto(-20), janela).dx).toBe(64);
        expect(prenderNaJanela(pilula(300), objeto(340), janela).dx).toBe(-74);
        expect(prenderNaJanela(pilula(100, -20), objeto(140, 0), janela).dy).toBe(24);
        expect(prenderNaJanela(pilula(100, 390), objeto(140, 380), janela).dy).toBe(-30);
    });

    it('objeto todo fora da janela: o rótulo não aparece', () => {
        expect(prenderNaJanela(pilula(500), objeto(520), janela).fora).toBe(true);
        expect(prenderNaJanela(pilula(100, -200), objeto(140, -180), janela).fora).toBe(true);
        // Parte dele dentro: aparece.
        expect(prenderNaJanela(pilula(-60), objeto(-40), janela).fora).toBe(false);
    });

    it('rótulo mais largo que a janela fica centrado', () => {
        expect(prenderNaJanela({ left: -10, top: 100, w: 420, h: 36 }, objeto(0), janela).dx).toBe(-5); // fica em -15, centrado
    });
});
