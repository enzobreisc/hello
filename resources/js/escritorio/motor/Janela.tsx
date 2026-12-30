import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';

/**
 * Um quadro por cima da cena (guia, folha da impressora, lembrança, aviso do Passeio): cortina escura, foco dentro, Esc
 * e clique fora fecham. O foco volta a quem chamou (o Escritorio devolve ao botão do objeto).
 */
export default function Janela({ titulo, rotulo, onFechar, children, classe = '' }: { titulo: string; rotulo?: string; onFechar: () => void; children: ReactNode; classe?: string }) {
    const id = useId();
    const raiz = useRef<HTMLDivElement>(null);
    const fechar = useRef(onFechar);
    fechar.current = onFechar;

    useEffect(() => {
        const anterior = document.activeElement as HTMLElement | null;
        raiz.current?.focus({ preventScroll: true });
        const aoTecla = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                fechar.current();
                return;
            }
            // Tab dá a volta dentro do quadro.
            if (e.key === 'Tab' && raiz.current) {
                const itens = [...raiz.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')];
                if (itens.length === 0) {
                    e.preventDefault();
                    return;
                }
                const primeiro = itens[0];
                const ultimo = itens[itens.length - 1];
                if (e.shiftKey && (document.activeElement === primeiro || document.activeElement === raiz.current)) {
                    e.preventDefault();
                    ultimo.focus();
                } else if (!e.shiftKey && document.activeElement === ultimo) {
                    e.preventDefault();
                    primeiro.focus();
                }
            }
        };
        document.addEventListener('keydown', aoTecla, true);
        return () => {
            document.removeEventListener('keydown', aoTecla, true);
            anterior?.focus?.({ preventScroll: true });
        };
    }, []);

    return (
        <div className="esc-cortina" onMouseDown={(e) => e.target === e.currentTarget && onFechar()}>
            <div ref={raiz} className={`esc-janela ${classe}`} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}>
                <div className="esc-janela-topo">
                    <h2 id={id}>{titulo}</h2>
                    {rotulo && <span className="esc-janela-rotulo">{rotulo}</span>}
                    <button type="button" className="esc-janela-fechar" onClick={onFechar} aria-label="Fechar">
                        <span aria-hidden="true">×</span>
                    </button>
                </div>
                <div className="esc-janela-corpo">{children}</div>
            </div>
        </div>
    );
}
