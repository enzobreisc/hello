import { useEffect, useRef } from 'react';

/** Dispara cada função uma vez, quando o tempo da ida passa pelo seu instante (sons e tremores). */
export function useMarcos(t: number, marcos: Array<[number, () => void]>) {
    const ultimo = useRef(t);
    const lista = useRef(marcos);
    lista.current = marcos;
    useEffect(() => {
        const antes = ultimo.current;
        ultimo.current = t;
        if (t <= antes) return;
        for (const [quando, f] of lista.current) {
            if (quando > antes && quando <= t) f();
        }
    }, [t]);
}
