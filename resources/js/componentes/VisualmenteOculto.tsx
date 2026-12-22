import type { ComponentPropsWithoutRef } from 'react';

/** Conteúdo só para leitor de tela (fica fora da vista, mas dentro da árvore de acessibilidade). */
export default function VisualmenteOculto({ style, ...resto }: ComponentPropsWithoutRef<'p'>) {
    return (
        <p
            {...resto}
            style={{
                position: 'absolute',
                width: 1,
                height: 1,
                margin: -1,
                padding: 0,
                overflow: 'hidden',
                clip: 'rect(0 0 0 0)',
                whiteSpace: 'nowrap',
                border: 0,
                ...style,
            }}
        />
    );
}
