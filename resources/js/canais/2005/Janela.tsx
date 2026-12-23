/**
 * Moldura de janela de 2005: barra de título em degradê com o ícone do programa, borda com relevo e os três
 * quadradinhos do canto. Os quadradinhos são só desenho (o jogo não minimiza nem fecha estas janelas), então
 * ficam fora da árvore de acessibilidade e não parecem clicáveis.
 */
import type { ReactNode, Ref } from 'react';

interface JanelaProps {
    titulo: string;
    icone: ReactNode;
    ativa: boolean;
    className?: string;
    /** Rótulo da região para leitor de tela; por padrão, o título. */
    rotulo?: string;
    /** Classe de animação passageira (sacudir, piscar). */
    efeito?: string | null;
    onAtivar?(): void;
    children: ReactNode;
    ref?: Ref<HTMLElement>;
    /** Conteúdo à direita da barra de título, antes dos quadradinhos. */
    extraNoTitulo?: ReactNode;
}

export function Janela({ titulo, icone, ativa, className, rotulo, efeito, onAtivar, children, ref, extraNoTitulo }: JanelaProps) {
    return (
        <section
            ref={ref}
            className={['c5-janela', ativa ? 'c5-janela--ativa' : '', efeito ?? '', className ?? ''].join(' ').trim()}
            aria-label={rotulo ?? titulo}
            onMouseDown={onAtivar}
            onFocus={onAtivar}
        >
            <header className="c5-janela__titulo">
                <span className="c5-janela__icone">{icone}</span>
                <span className="c5-janela__nome">{titulo}</span>
                {extraNoTitulo}
                <span className="c5-janela__cantos" aria-hidden="true">
                    <span className="c5-canto c5-canto--min" />
                    <span className="c5-canto c5-canto--max" />
                    <span className="c5-canto c5-canto--fechar" />
                </span>
            </header>
            <div className="c5-janela__corpo">{children}</div>
        </section>
    );
}
