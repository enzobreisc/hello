import { useEffect, useRef, useState } from 'react';

import { EVENTO_DE_CONQUISTA, type ConquistaNova } from './avisos';
import './conquistas.css';

/** Quanto o aviso fica na tela. */
export const DURACAO_DO_AVISO_MS = 5000;

/**
 * O aviso discreto de conquista: um selinho no canto, `role="status"` (leitor de tela anuncia sem roubar o foco),
 * sem som, some sozinho. O título entra como texto: o React escapa. Com `prefers-reduced-motion` não anima (no CSS).
 */
export default function AvisoDeConquista() {
    const [fila, setFila] = useState<ConquistaNova[]>([]);
    const tempo = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        const ouvir = (e: Event) => {
            const novas = (e as CustomEvent<ConquistaNova[]>).detail;
            if (Array.isArray(novas)) setFila((f) => [...f, ...novas]);
        };
        window.addEventListener(EVENTO_DE_CONQUISTA, ouvir);
        return () => window.removeEventListener(EVENTO_DE_CONQUISTA, ouvir);
    }, []);

    const atual = fila[0];
    useEffect(() => {
        if (!atual) return;
        tempo.current = setTimeout(() => setFila((f) => f.slice(1)), DURACAO_DO_AVISO_MS);
        return () => {
            if (tempo.current) clearTimeout(tempo.current);
        };
    }, [atual]);

    return (
        <div className="cq-aviso-lugar" role="status" aria-live="polite">
            {atual && (
                <p className="cq-aviso" key={`${atual.codigo}-${fila.length}`}>
                    <span className="cq-aviso-selo" aria-hidden="true">★</span>
                    <span>
                        <small>Conquista nova</small>
                        <b>{atual.titulo}</b>
                    </span>
                    <a href="/conquistas">Ver</a>
                </p>
            )}
        </div>
    );
}
