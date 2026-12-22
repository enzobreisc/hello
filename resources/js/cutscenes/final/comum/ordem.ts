import { useRef } from 'react';

/**
 * Número do nó no roteiro ('s12' -> 12, 'c19b' -> 19). Nós de escolha ('esc2') não
 * têm número: o palco mantém o último visto. Serve para estados que acumulam (o
 * quadro já desenhado, a luz já apagada) sem o palco precisar ler o roteiro inteiro.
 */
export function numeroDoNo(no: string | null | undefined): number | null {
    const m = no ? /^[sc](\d+)/.exec(no) : null;
    return m ? Number(m[1]) : null;
}

export function useNumeroDoNo(no: string | null | undefined): number {
    const ultimo = useRef(0);
    const n = numeroDoNo(no);
    if (n !== null) ultimo.current = n;
    else if (no == null) ultimo.current = 0;
    return ultimo.current;
}
