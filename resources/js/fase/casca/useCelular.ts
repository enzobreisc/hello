import { useSyncExternalStore } from 'react';

/** Abaixo disto a casca vira uma coluna só, com três abas no rodapé. O CSS usa o mesmo número. */
export const LARGURA_DO_CELULAR = 900;
const CONSULTA = `(max-width: ${LARGURA_DO_CELULAR - 0.02}px)`;

function assinar(aviso: () => void): () => void {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
    const lista = window.matchMedia(CONSULTA);
    lista.addEventListener?.('change', aviso);
    return () => lista.removeEventListener?.('change', aviso);
}

function agora(): boolean {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(CONSULTA).matches;
}

/** Verdadeiro na largura de celular. Sem `matchMedia` (testes, servidor) vale o desktop. */
export function useCelular(): boolean {
    return useSyncExternalStore(assinar, agora, () => false);
}
