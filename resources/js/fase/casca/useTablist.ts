import type { KeyboardEvent } from 'react';

/**
 * Setas, Home e End numa lista de abas (padrão WAI-ARIA, ativação automática): move o foco e escolhe a aba.
 * `ids` são as abas que aceitam foco (as desligadas ficam de fora); cada aba precisa de `id={`${prefixo}-${id}`}`.
 */
export function useTablist(ids: readonly string[], ativa: string, escolher: (id: string) => void, prefixo: string, vertical = false) {
    return (e: KeyboardEvent<HTMLElement>) => {
        const i = ids.indexOf(ativa);
        const proxima = vertical ? 'ArrowDown' : 'ArrowRight';
        const anterior = vertical ? 'ArrowUp' : 'ArrowLeft';
        let alvo: number | null = null;
        if (e.key === proxima) alvo = (i + 1) % ids.length;
        else if (e.key === anterior) alvo = (i - 1 + ids.length) % ids.length;
        else if (e.key === 'Home') alvo = 0;
        else if (e.key === 'End') alvo = ids.length - 1;
        if (alvo === null || ids.length === 0) return;
        e.preventDefault();
        escolher(ids[alvo]);
        document.getElementById(`${prefixo}-${ids[alvo]}`)?.focus();
    };
}
