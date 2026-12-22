import { useEffect, useRef } from 'react';

interface Props {
    titulo: string;
    texto: string;
    exemplo: string;
    /** Título da moldura do documento ("MANUAL DO MONTADOR", "Manual do banco", "guia.md"). */
    cabecalho: string;
    rotuloFechar: string;
    onFechar: () => void;
}

/** Doc de ajuda (dt, db, de): diálogo com foco no botão de fechar, Esc fecha e o foco volta a quem abriu. */
export default function DocDeAjuda({ titulo, texto, exemplo, cabecalho, rotuloFechar, onFechar }: Props) {
    const fechar = useRef<HTMLButtonElement>(null);
    const caixa = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const anterior = document.activeElement as HTMLElement | null;
        fechar.current?.focus();
        return () => anterior?.focus?.();
    }, []);

    const teclado = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            onFechar();
            return;
        }
        if (e.key === 'Tab' && caixa.current) {
            // Prende o foco dentro do diálogo.
            const itens = caixa.current.querySelectorAll<HTMLElement>('button, [href], [tabindex]:not([tabindex="-1"])');
            if (itens.length === 0) return;
            const primeiro = itens[0];
            const ultimo = itens[itens.length - 1];
            if (e.shiftKey && document.activeElement === primeiro) {
                e.preventDefault();
                ultimo.focus();
            } else if (!e.shiftKey && document.activeElement === ultimo) {
                e.preventDefault();
                primeiro.focus();
            }
        }
    };

    return (
        <div className="doc-fundo" onKeyDown={teclado}>
            <div ref={caixa} className="doc" role="dialog" aria-modal="true" aria-labelledby="doc-titulo">
                <div className="doc-cabecalho">{cabecalho}</div>
                <h2 id="doc-titulo">{titulo}</h2>
                <p className="doc-texto">{texto}</p>
                {exemplo && (
                    <div className="doc-exemplo-bloco">
                        <div className="doc-exemplo-rotulo">EXEMPLO</div>
                        <pre className="doc-exemplo">{exemplo}</pre>
                    </div>
                )}
                <button ref={fechar} type="button" className="doc-fechar" onClick={onFechar}>
                    {rotuloFechar}
                </button>
            </div>
        </div>
    );
}
