import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

/** Objeto em destaque (folha, disquete, página, pôster): entra girando de leve e fica até o próximo nó. */
export default function Objeto({ chave, reduzir, rotulo, children }: { chave: string; reduzir: boolean; rotulo: string; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        ref.current?.animate(
            reduzir
                ? [{ opacity: 0 }, { opacity: 1 }]
                : [
                      { opacity: 0, transform: 'translateX(-50%) translateY(40px) rotate(-8deg) scale(0.8)' },
                      { opacity: 1, transform: 'translateX(-50%) translateY(-6px) rotate(1.5deg) scale(1.02)', offset: 0.7 },
                      { opacity: 1, transform: 'translateX(-50%) translateY(0) rotate(-1deg) scale(1)' },
                  ],
            { duration: reduzir ? 400 : 700, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' },
        );
    }, [chave, reduzir]);
    return (
        <div ref={ref} key={chave} className="hp-objeto" role="img" aria-label={rotulo}>
            {children}
        </div>
    );
}
