import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { EscritorioDoServidor } from '../tipos';
import { lerPosicao, useEscritorio } from './useEscritorio';
import conteudoJson from '../../../../docs/escritorios/1985.json';

const conteudo = { ...conteudoJson, passeio_tarefas: [] } as unknown as EscritorioDoServidor;

/** Um <g> de verdade para o dev, ligado ao hook como a cena faria. */
function comDev(r: ReturnType<typeof renderHook<ReturnType<typeof useEscritorio>, unknown>>) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    act(() => r.result.current.devRef(g));
    return g;
}

beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] });
});
afterEach(() => vi.useRealTimers());

describe('useEscritorio', () => {
    it('o dev começa no waypoint do contrato e o desenho nasce já no lugar', () => {
        const r = renderHook(() => useEscritorio(conteudo, false));
        expect(r.result.current.no).toBe('w-xt');
        expect(comDev(r).getAttribute('transform')).toBe('translate(0 0)');
    });

    it('anda até o destino em no máximo 800 ms e chega, rodando o que pediram', () => {
        const aoChegar = vi.fn();
        const r = renderHook(() => useEscritorio(conteudo, false));
        const g = comDev(r);

        act(() => r.result.current.irPara('w-dalva', { aoChegar, anuncio: 'Você está perto da Dalva.' }));
        expect(r.result.current.caminhando).toBe(true);
        expect(r.result.current.destino).toBe('w-dalva');
        expect(aoChegar).not.toHaveBeenCalled();

        act(() => vi.advanceTimersByTime(300));
        // No meio da caminhada o dev está entre os dois pontos.
        const [dx] = (g.getAttribute('transform') ?? '').match(/-?\d+(\.\d+)?/g)!.map(Number);
        expect(dx).toBeLessThan(0);
        expect(dx).toBeGreaterThan(-471);

        act(() => vi.advanceTimersByTime(500));
        expect(r.result.current.caminhando).toBe(false);
        expect(r.result.current.no).toBe('w-dalva');
        expect(aoChegar).toHaveBeenCalledTimes(1);
        expect(r.result.current.anuncio).toBe('Você está perto da Dalva.');
        expect(g.getAttribute('transform')).toBe('translate(-471 0)');
    });

    it('um segundo toque cancela a caminhada e chega na hora, sem esperar', () => {
        const primeiro = vi.fn();
        const segundo = vi.fn();
        const r = renderHook(() => useEscritorio(conteudo, false));
        const g = comDev(r);

        act(() => r.result.current.irPara('w-dalva', { aoChegar: primeiro }));
        act(() => vi.advanceTimersByTime(100));
        act(() => r.result.current.irPara('w-porta', { aoChegar: segundo }));

        expect(r.result.current.caminhando).toBe(false);
        expect(r.result.current.no).toBe('w-porta');
        expect(segundo).toHaveBeenCalledTimes(1);
        expect(primeiro).not.toHaveBeenCalled();
        expect(g.getAttribute('transform')).toBe('translate(359 0)');
        // E a caminhada cancelada não chega depois.
        act(() => vi.advanceTimersByTime(2000));
        expect(r.result.current.no).toBe('w-porta');
        expect(primeiro).not.toHaveBeenCalled();
    });

    it('com movimento reduzido o dev aparece no destino, sem andar', () => {
        const aoChegar = vi.fn();
        const r = renderHook(() => useEscritorio(conteudo, true));
        const g = comDev(r);

        act(() => r.result.current.irPara('w-bandeja', { aoChegar }));
        expect(r.result.current.caminhando).toBe(false);
        expect(r.result.current.no).toBe('w-bandeja');
        expect(aoChegar).toHaveBeenCalledTimes(1);
        expect(g.getAttribute('transform')).toBe('translate(-226 0)');
    });

    it('ir para onde já está chega na hora; ir para waypoint que não existe não faz nada', () => {
        const aoChegar = vi.fn();
        const r = renderHook(() => useEscritorio(conteudo, false));
        act(() => r.result.current.irPara('w-xt', { aoChegar }));
        expect(aoChegar).toHaveBeenCalledTimes(1);
        act(() => r.result.current.irPara('w-fantasma', { aoChegar }));
        expect(aoChegar).toHaveBeenCalledTimes(1);
        expect(r.result.current.no).toBe('w-xt');
    });

    it('guarda a posição só neste navegador e volta a ela; id de waypoint que não existe é ignorado', () => {
        const r = renderHook(() => useEscritorio(conteudo, true));
        act(() => r.result.current.irPara('w-naldo'));
        expect(window.localStorage.getItem('hello:escritorio:1')).toBe('w-naldo');

        expect(renderHook(() => useEscritorio(conteudo, true)).result.current.no).toBe('w-naldo');

        window.localStorage.setItem('hello:escritorio:1', '../../etc/passwd');
        expect(lerPosicao(conteudo)).toBeNull();
        expect(renderHook(() => useEscritorio(conteudo, true)).result.current.no).toBe('w-xt');
    });

    it('a posição nunca vai ao servidor', () => {
        const fetch = vi.spyOn(globalThis, 'fetch');
        const r = renderHook(() => useEscritorio(conteudo, false));
        act(() => r.result.current.irPara('w-porta'));
        act(() => vi.advanceTimersByTime(1000));
        expect(fetch).not.toHaveBeenCalled();
    });
});
