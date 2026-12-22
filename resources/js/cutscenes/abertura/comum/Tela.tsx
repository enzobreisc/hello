import type { ReactNode } from 'react';

/**
 * Tela de tubo (CRT) desenhada em SVG: fundo, linhas de texto, cursor, varredura e cintilação.
 * É também o rosto do Hello: `brilho` sobe quando ele fala.
 */
export interface TelaProps {
    x: number;
    y: number;
    w: number;
    h: number;
    fundo: string;
    cor: string;
    linhas: string[];
    tamanho?: number;
    fonte?: string;
    cursor?: boolean | 'pequeno';
    brilho?: number;
    /** Texto tremendo (pânico do Hello). */
    tremendo?: boolean;
    raio?: number;
    children?: ReactNode;
    id: string;
}

export default function Tela({
    x,
    y,
    w,
    h,
    fundo,
    cor,
    linhas,
    tamanho = 26,
    fonte = "'VT323', 'IBM Plex Mono', monospace",
    cursor = true,
    brilho = 0,
    tremendo = false,
    raio = 10,
    children,
    id,
}: TelaProps) {
    const entre = tamanho * 1.05;
    const ultima = linhas[linhas.length - 1] ?? '';
    const clip = `hp-tela-${id}`;
    return (
        <g aria-hidden="true">
            <clipPath id={clip}>
                <rect x={x} y={y} width={w} height={h} rx={raio} />
            </clipPath>
            <g clipPath={`url(#${clip})`}>
                <rect x={x} y={y} width={w} height={h} fill={fundo} />
                <rect x={x} y={y} width={w} height={h} fill={cor} opacity={0.05 + brilho * 0.12} style={{ transition: 'opacity .5s' }} />
                <g className="hp-crt">
                    <g className={tremendo ? 'hp-tremido' : undefined} fontFamily={fonte} fontSize={tamanho} fill={cor}>
                        {linhas.map((l, i) => (
                            <text key={i} x={x + tamanho * 0.7} y={y + tamanho * 1.2 + i * entre} xmlSpace="preserve">
                                {l}
                            </text>
                        ))}
                        {cursor && (
                            <rect
                                className="hp-pisca"
                                x={x + tamanho * 0.7 + ultima.length * tamanho * 0.5}
                                y={y + tamanho * 0.45 + (linhas.length - 1) * entre + (cursor === 'pequeno' ? tamanho * 0.55 : 0)}
                                width={tamanho * 0.5}
                                height={cursor === 'pequeno' ? tamanho * 0.25 : tamanho * 0.85}
                                fill={cor}
                            />
                        )}
                    </g>
                    {children}
                </g>
                {/* linhas de varredura e a faixa clara que desce */}
                <g opacity="0.16">
                    {Array.from({ length: Math.ceil(h / 4) }, (_, i) => (
                        <rect key={i} x={x} y={y + i * 4} width={w} height="1.4" fill="#000" />
                    ))}
                </g>
                <rect className="hp-varredura" x={x} y={y} width={w} height="26" fill={cor} opacity="0.05" />
            </g>
        </g>
    );
}
