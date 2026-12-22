/**
 * Tela azul de IDE de 1989 (pc-1989.svg / tela-1989.svg): barra de menu cinza, moldura de borda
 * dupla, texto amarelo e barra de status. Sem marca: só a linguagem visual da época.
 */
export interface TelaTurboProps {
    x: number;
    y: number;
    w: number;
    h: number;
    titulo: string;
    linhas: string[];
    status: string;
    destaque?: number;
    brilho?: number;
    tremendo?: boolean;
}

export default function TelaTurbo({ x, y, w, h, titulo, linhas, status, destaque, brilho = 0, tremendo = false }: TelaTurboProps) {
    const fs = 15;
    return (
        <g aria-hidden="true" fontFamily="'VT323', 'IBM Plex Mono', monospace" className="hp-crt">
            <rect x={x} y={y} width={w} height={h} fill="#0000A8" />
            <rect x={x} y={y} width={w} height={h} fill="#FFFF55" opacity={brilho * 0.06} style={{ transition: 'opacity .5s' }} />
            <rect x={x} y={y} width={w} height={16} fill="#A8A8A8" />
            <text x={x + 8} y={y + 13} fontSize={fs} fill="#101218">
                File  Edit  Run  Compile
            </text>
            <g className={tremendo ? 'hp-tremido' : undefined}>
                <rect x={x + 6} y={y + 24} width={w - 12} height={h - 56} fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
                <rect x={x + 9} y={y + 27} width={w - 18} height={h - 62} fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
                <rect x={x + w / 2 - 40} y={y + 20} width={80} height={12} fill="#0000A8" />
                <text x={x + w / 2} y={y + 30} fontSize={fs} fill="#FFFFFF" textAnchor="middle">
                    {titulo}
                </text>
                {linhas.map((l, i) => (
                    <g key={i}>
                        {destaque === i && <rect x={x + 12} y={y + 38 + i * 17} width={w - 24} height={17} fill="#00A8A8" />}
                        <text x={x + 16} y={y + 51 + i * 17} fontSize={fs + 2} fill={destaque === i ? '#FFFFFF' : '#FFFF55'} xmlSpace="preserve">
                            {l}
                        </text>
                    </g>
                ))}
            </g>
            <rect x={x} y={y + h - 16} width={w} height={16} fill="#A8A8A8" />
            <text x={x + 8} y={y + h - 3} fontSize={fs} fill="#101218">
                {status}
            </text>
        </g>
    );
}
