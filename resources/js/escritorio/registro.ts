import { useEffect, useState } from 'react';

import type { PacoteDaCena } from './motor/Cena';

/** O que o pacote de uma época entrega: a arte (o desenho e o dev) e os rótulos que ela mesma sabe. */
export interface PacoteDoEscritorio extends PacoteDaCena {
    /** "1985 · Assembly": a pílula da época na barra de cima. */
    pilula: string;
    /** Que variante do cenário vale para `feitas` tarefas, com a porta aberta ou não. */
    epocaDoCenario: (feitas: number, portaAberta: boolean) => 'jan' | 'mar' | 'dez';
    /** Que sprite o dev usa (a arte da época decide; sem isto, o único que ela tem). */
    varianteDoDev?: (feitas: number, portaAberta: boolean) => string;
}

/**
 * UMA LINHA POR ÉPOCA. Cada pacote desce só quando a fase daquela época abre (import dinâmico, como os canais).
 * Para plugar um escritório novo: acrescente a linha do ano abaixo e crie `resources/js/escritorio/<ano>/index.ts`
 * (ver docs/v2/motor.md). O motor (`motor/`) não muda.
 */
const CARREGAR: Record<number, () => Promise<PacoteDoEscritorio>> = {
    1985: () => import('./1985').then((m) => m.default),
    1989: () => import('./1989').then((m) => m.default),
    2000: () => import('./2000').then((m) => m.default),
    2005: () => import('./2005').then((m) => m.default),
    2015: () => import('./2015').then((m) => m.default),
    2026: () => import('./2026').then((m) => m.default),
};

const pedidos = new Map<number, Promise<PacoteDoEscritorio>>();

export function temEscritorio(ano: number): boolean {
    return Object.hasOwn(CARREGAR, ano);
}

/** Começa a baixar o pacote da época. Repetir não baixa de novo. */
export function carregarEscritorio(ano: number): Promise<PacoteDoEscritorio> | null {
    if (!temEscritorio(ano)) return null;
    let p = pedidos.get(ano);
    if (!p) {
        p = CARREGAR[ano]();
        pedidos.set(ano, p);
    }
    return p;
}

/** O pacote da época, ou null enquanto desce (ou se a época não tem escritório no registro). */
export function usePacoteDoEscritorio(ano: number): PacoteDoEscritorio | null {
    const [pacote, setPacote] = useState<PacoteDoEscritorio | null>(null);

    useEffect(() => {
        let vivo = true;
        setPacote(null);
        void carregarEscritorio(ano)?.then((p) => {
            if (vivo) setPacote(p);
        });
        return () => {
            vivo = false;
        };
    }, [ano]);

    return pacote;
}
