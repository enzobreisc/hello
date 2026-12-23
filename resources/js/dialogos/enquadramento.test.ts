import { describe, expect, it } from 'vitest';

import { apertar, distribuir, focoDoPlano, pontosNoQuadro, type Lugares } from '../cutscenes/comum/conversa';
import { caminhoDaCena, enquadrar } from './enquadramento';
import { mapaDeNos } from './roteiro';
import type { NoDoRoteiro, Roteiro } from './tipos';

function no(id: string, falante: string, extra: Partial<NoDoRoteiro> = {}): NoDoRoteiro {
    return { id, cena: 'chegada', falante, emocao: 'neutro', texto: '…', vai_para: null, ...extra } as NoDoRoteiro;
}

const ROTEIRO = {
    personagens: [
        { id: 'hello', nome: 'Hello', cor: '#5CFF8F', humor_padrao: 'curioso' },
        { id: 'dalva', nome: 'Dalva', cor: '#E8B86B', humor_padrao: 'serio' },
        { id: 'naldo', nome: 'Naldo', cor: '#7FB8E6', humor_padrao: 'animado' },
        { id: 'tadeu', nome: 'Tadeu', cor: '#D9825B', humor_padrao: 'brincalhao' },
    ],
} as unknown as Roteiro;

const LUGARES: Lugares = {
    esquerda: { x: 300, y: 600 },
    direita: { x: 1100, y: 600 },
    hello: { x: 700, y: 250, lado: 'esquerda' },
    helloAlt: { x: 900, y: 250, lado: 'direita' },
    preferidos: { dalva: 'direita' },
};

describe('quem está em cena', () => {
    it('entra quem fala, na ordem; narração e Hello não viram retrato', () => {
        const e = enquadrar(ROTEIRO, [no('c1', 'narracao'), no('c2', 'naldo'), no('c3', 'hello')], no('c4', 'dalva'));
        expect(e.atores.map((a) => a.id)).toEqual(['naldo', 'dalva']);
    });

    it('cabem duas pessoas: quem não fala há mais tempo sai', () => {
        const e = enquadrar(ROTEIRO, [no('c1', 'tadeu'), no('c2', 'naldo')], no('c3', 'dalva'));
        expect(e.atores.map((a) => a.id)).toEqual(['naldo', 'dalva']);
    });

    it('os cartões "Quem foi" esvaziam a cena', () => {
        const e = enquadrar(ROTEIRO, [no('c1', 'dalva')], no('q1', 'narracao', { cena: 'cartoes' }));
        expect(e.atores).toEqual([]);
        expect(e.plano).toBe('geral');
    });

    it('recado gravado de outra época não entra de corpo: toca na tela do PC', () => {
        const e = enquadrar(ROTEIRO, [no('c1', 'naldo')], no('c2', 'dalva', { acao: 'Voz de caderno, de um arquivo de 1985.' }));
        expect(e.atores.map((a) => a.id)).toEqual(['naldo']);
        expect(e.plano).toBe('tela');
    });
});

describe('olhar e pose de quem escuta', () => {
    it('quem escuta olha para quem fala e reage ao tom', () => {
        const e = enquadrar(ROTEIRO, [no('c1', 'naldo', { emocao: 'animado' })], no('c2', 'dalva', { emocao: 'irritado' }));
        const naldo = e.atores.find((a) => a.id === 'naldo')!;
        const dalva = e.atores.find((a) => a.id === 'dalva')!;
        expect(naldo.olhaPara).toBe('dalva');
        expect(naldo.emocao).toBe('constrangido');
        expect(dalva.olhaPara).toBe('naldo');
        expect(dalva.emocao).toBe('irritado');
    });

    it('quando o Hello fala, todos olham para a tela', () => {
        const e = enquadrar(ROTEIRO, [no('c1', 'naldo'), no('c2', 'dalva')], no('c3', 'hello'));
        expect(e.atores.every((a) => a.olhaPara === 'hello')).toBe(true);
        expect(e.plano).toBe('tela');
    });
});

describe('plano', () => {
    const dois = [no('c1', 'naldo'), no('c2', 'dalva')];

    it('duas pessoas conversando: frente a frente', () => {
        expect(enquadrar(ROTEIRO, dois, no('c3', 'naldo')).plano).toBe('dupla');
    });

    it('susto com interjeição: plano de reação em quem escuta', () => {
        const e = enquadrar(ROTEIRO, dois, no('c3', 'naldo', { emocao: 'surpreso', efeito: { tipo: 'interjeicao', valor: '!!' } }));
        expect(e.plano).toBe('reacao');
        expect(e.alvos[0]).toBe('dalva');
    });

    it('momento sincero: close em quem fala', () => {
        expect(enquadrar(ROTEIRO, dois, no('c3', 'dalva', { emocao: 'sincero' })).plano).toBe('fala');
    });

    it('close de objeto e narração', () => {
        expect(enquadrar(ROTEIRO, dois, no('c3', 'dalva', { efeito: { tipo: 'objeto', valor: 'folha' } })).plano).toBe('objeto');
        expect(enquadrar(ROTEIRO, dois, no('c3', 'narracao')).plano).toBe('geral');
    });

    it('o roteiro pode pedir o plano pelo nome no efeito de câmera', () => {
        const e = enquadrar(ROTEIRO, dois, no('c3', 'dalva', { efeito: { tipo: 'camera', valor: 'plano de reação: o Naldo engole seco' } }));
        expect(e.plano).toBe('reacao');
        expect(e.alvos[0]).toBe('naldo');
    });
});

describe('caminho da cena', () => {
    it('para no primeiro nó de outra cena', () => {
        const nos = [no('s1', 'naldo', { cena: 'saida' }), no('c1', 'dalva'), no('c2', 'naldo')];
        const mapa = mapaDeNos({ nos } as Roteiro);
        expect(caminhoDaCena(['s1', 'c1', 'c2'], mapa, no('c3', 'dalva')).map((n) => n.id)).toEqual(['c1', 'c2']);
    });
});

describe('lugares no palco', () => {
    const atores = enquadrar(ROTEIRO, [no('c1', 'naldo')], no('c2', 'dalva')).atores;

    it('respeita o lado preferido e põe o outro do lado oposto', () => {
        expect(distribuir(atores, LUGARES)).toEqual({ naldo: 'esquerda', dalva: 'direita' });
    });

    it('o balão de quem está à esquerda abre para a direita, e vice-versa', () => {
        const p = pontosNoQuadro(atores, LUGARES);
        expect(p.naldo.abre).toBe('direita');
        expect(p.dalva.abre).toBe('esquerda');
    });

    it('o balão do Hello troca de lado para não cobrir quem está em cena', () => {
        const so = enquadrar(ROTEIRO, [], no('c1', 'naldo')).atores;
        expect(pontosNoQuadro(so, LUGARES).hello).toMatchObject({ x: 900, abre: 'direita' });
        // os dois lados ocupados: fica no lado de sempre
        expect(pontosNoQuadro(atores, LUGARES).hello).toMatchObject({ x: 700, abre: 'esquerda' });
    });

    it('com gente dos dois lados, o balão do Hello desce da tela do PC sobre a bancada', () => {
        const cheio = { ...LUGARES, helloAlt: undefined, helloCheio: { x: 800, y: 420 } };
        expect(pontosNoQuadro(atores, cheio).hello).toEqual({ x: 800, y: 420, abre: 'centro', abaixo: true });
    });

    it('em tela mais quadrada, quem está nos lados chega para dentro até a cabeça caber', () => {
        expect(apertar(LUGARES, 0)).toBe(LUGARES);
        const lugares = { ...LUGARES, direita: { x: 1150, y: 600 } };
        const apertado = apertar(lugares, 107);
        expect(apertado.direita.x + 380 * 0.42).toBeLessThanOrEqual(1280 - 107);
        expect(apertado.esquerda).toBe(lugares.esquerda);
    });

    it('a dupla enquadra as duas cabeças sem passar do zoom suave', () => {
        const f = focoDoPlano('dupla', ['naldo', 'dalva'], distribuir(atores, LUGARES), LUGARES)!;
        expect(f.x).toBe(700);
        expect(f.s).toBeGreaterThanOrEqual(1);
        expect(f.s).toBeLessThanOrEqual(1.08);
    });
});
