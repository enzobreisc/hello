import { useEffect, useState } from 'react';

const CONSULTA = '(prefers-reduced-motion: reduce)';

/** Verdadeiro quando o sistema pede menos movimento. Cutscenes devem respeitar. */
export function useReduzirMovimento(): boolean {
    const [reduzir, setReduzir] = useState<boolean>(() =>
        typeof window !== 'undefined' && typeof window.matchMedia === 'function'
            ? window.matchMedia(CONSULTA).matches
            : false,
    );

    useEffect(() => {
        if (typeof window.matchMedia !== 'function') {
            return;
        }
        const consulta = window.matchMedia(CONSULTA);
        const aoMudar = (e: MediaQueryListEvent) => setReduzir(e.matches);
        consulta.addEventListener('change', aoMudar);
        return () => consulta.removeEventListener('change', aoMudar);
    }, []);

    return reduzir;
}
