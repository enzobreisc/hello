import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent, RefObject } from 'react';

/** Menor altura do console que ainda mostra as abas e uma linha de resultado; o editor também guarda um mínimo. */
export const ALTURA_MINIMA_DO_CONSOLE = 120;
const ALTURA_MINIMA_DO_EDITOR = 200;
const PASSO = 24;
const CHAVE_DA_ALTURA = 'hello:console:altura';

export function lerAlturaGuardada(): number | null {
    try {
        const n = Number(window.localStorage.getItem(CHAVE_DA_ALTURA));
        return Number.isFinite(n) && n >= ALTURA_MINIMA_DO_CONSOLE ? n : null;
    } catch {
        return null;
    }
}

function guardarAltura(altura: number | null): void {
    try {
        if (altura === null) window.localStorage.removeItem(CHAVE_DA_ALTURA);
        else window.localStorage.setItem(CHAVE_DA_ALTURA, String(Math.round(altura)));
    } catch {
        // Sem armazenamento: a altura vale só nesta página.
    }
}

interface Props {
    /** O contêiner que guarda o editor e o console (a divisória é filha dele). */
    centro: RefObject<HTMLElement | null>;
    onAltura: (altura: number | null) => void;
}

/**
 * A divisória entre o editor e o console: arrasta com o ponteiro, e com o teclado (setas, PageUp/PageDown, Home, End).
 * Duplo clique volta à altura de sempre.
 */
export default function DivisoriaDoConsole({ centro, onAltura }: Props) {
    const arrastando = useRef(false);
    const [medidas, setMedidas] = useState({ max: ALTURA_MINIMA_DO_CONSOLE, agora: ALTURA_MINIMA_DO_CONSOLE });

    const limites = useCallback(() => {
        const total = centro.current?.clientHeight ?? 0;
        return { min: ALTURA_MINIMA_DO_CONSOLE, max: Math.max(ALTURA_MINIMA_DO_CONSOLE, total - ALTURA_MINIMA_DO_EDITOR) };
    }, [centro]);

    const atual = useCallback(() => centro.current?.querySelector<HTMLElement>('.casca-console')?.getBoundingClientRect().height ?? ALTURA_MINIMA_DO_CONSOLE, [centro]);

    const medir = useCallback(() => setMedidas({ max: limites().max, agora: Math.round(atual()) }), [limites, atual]);

    const aplicar = useCallback(
        (altura: number) => {
            const { min, max } = limites();
            const final = Math.round(Math.min(max, Math.max(min, altura)));
            onAltura(final);
            guardarAltura(final);
            setMedidas({ max, agora: final });
        },
        [limites, onAltura],
    );

    // Janela que encolhe: o console não pode passar do que sobra. A medida também é refeita na primeira vez e a cada resize.
    useEffect(() => {
        medir();
        const aoRedimensionar = () => {
            const guardada = lerAlturaGuardada();
            if (guardada !== null) aplicar(guardada);
            else medir();
        };
        window.addEventListener('resize', aoRedimensionar);
        return () => window.removeEventListener('resize', aoRedimensionar);
    }, [aplicar, medir]);

    const aoMover = (e: PointerEvent<HTMLDivElement>) => {
        if (!arrastando.current || !centro.current) return;
        aplicar(centro.current.getBoundingClientRect().bottom - e.clientY);
    };

    const aoTeclar = (e: KeyboardEvent<HTMLDivElement>) => {
        const { min, max } = limites();
        const agora = atual();
        const novo: Record<string, number> = { ArrowUp: agora + PASSO, ArrowDown: agora - PASSO, PageUp: agora + PASSO * 4, PageDown: agora - PASSO * 4, Home: max, End: min };
        if (e.key in novo) {
            e.preventDefault();
            aplicar(novo[e.key]);
        }
    };

    return (
        <div
            className="casca-divisoria"
            role="separator"
            aria-orientation="horizontal"
            aria-label="Altura do console"
            aria-valuemin={ALTURA_MINIMA_DO_CONSOLE}
            aria-valuemax={medidas.max}
            aria-valuenow={medidas.agora}
            tabIndex={0}
            title="Arraste, ou use as setas, para mudar a altura do console. Duplo clique volta ao tamanho de sempre."
            onPointerDown={(e) => {
                arrastando.current = true;
                e.currentTarget.setPointerCapture?.(e.pointerId);
            }}
            onPointerMove={aoMover}
            onPointerUp={(e) => {
                arrastando.current = false;
                e.currentTarget.releasePointerCapture?.(e.pointerId);
            }}
            onDoubleClick={() => {
                onAltura(null);
                guardarAltura(null);
            }}
            onKeyDown={aoTeclar}
        />
    );
}
