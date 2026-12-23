import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DURACAO_DA_SAIDA, useSaida } from './useSaida';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const montar = (aberta: boolean) => renderHook(({ a }) => useSaida(a), { initialProps: { a: aberta } });

describe('useSaida (mesa → editor)', () => {
    it('aberta: montada e sem saída', () => {
        expect(montar(true).result.current).toEqual({ montada: true, saindo: false });
    });

    it('fechada desde o começo: nada na tela', () => {
        expect(montar(false).result.current).toEqual({ montada: false, saindo: false });
    });

    it('ao fechar, continua montada durante a saída e some depois', () => {
        const { result, rerender } = montar(true);
        rerender({ a: false });
        // Nenhum quadro sem a mesa antes da saída.
        expect(result.current).toEqual({ montada: true, saindo: true });
        act(() => vi.advanceTimersByTime(DURACAO_DA_SAIDA - 1));
        expect(result.current.montada).toBe(true);
        act(() => vi.advanceTimersByTime(1));
        expect(result.current).toEqual({ montada: false, saindo: false });
    });

    it('reabrir no meio da saída cancela a saída', () => {
        const { result, rerender } = montar(true);
        rerender({ a: false });
        act(() => vi.advanceTimersByTime(50));
        rerender({ a: true });
        expect(result.current).toEqual({ montada: true, saindo: false });
        act(() => vi.advanceTimersByTime(DURACAO_DA_SAIDA * 2));
        expect(result.current).toEqual({ montada: true, saindo: false });
    });

    it('com duração zero não há saída', () => {
        const { result, rerender } = renderHook(({ a }) => useSaida(a, 0), { initialProps: { a: true } });
        rerender({ a: false });
        expect(result.current).toEqual({ montada: false, saindo: false });
    });
});
