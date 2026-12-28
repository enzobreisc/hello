import { useSyncExternalStore } from 'react';

const CONSULTA = '(hover: none) and (pointer: coarse)';

function assinar(aviso: () => void): () => void {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
    const lista = window.matchMedia(CONSULTA);
    lista.addEventListener?.('change', aviso);
    return () => lista.removeEventListener?.('change', aviso);
}

function agora(): boolean {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(CONSULTA).matches;
}

/** Verdadeiro quando o aparelho é de toque (celular, tablet): atalho de teclado não existe lá, então a tela não o anuncia. */
export function useToque(): boolean {
    return useSyncExternalStore(assinar, agora, () => false);
}
