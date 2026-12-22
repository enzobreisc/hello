/**
 * Sinais gráficos de mangá que carregam a emoção a 96 px: gota, rubor, zzz,
 * marca de raiva, "?" e "!" desenhados (sem fonte), brilhos e linhas.
 */
import type { Extra } from '../emocoes';
import { AMBAR, CONTORNO, PAPEL } from '../cores';

export interface PontosExtras {
    olhoE: [number, number];
    olhoD: [number, number];
    boca: [number, number];
    testa: [number, number];
    tempora: [number, number]; // lado direito da cabeça, onde escorre a gota
    canto: [number, number]; // espaço livre acima e à direita
    larguraCabeca: number;
}

const AGUA = '#9ED8FF';
const AGUA_TRACO = '#2F6FAE';
const RUBOR = '#FF6F7A';

function Gota({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
    return (
        <path
            transform={`translate(${x} ${y}) scale(${s})`}
            d="M0 -6Q4.6 0 4.6 2.6A4.6 4.6 0 0 1 -4.6 2.6Q-4.6 0 0 -6Z"
            fill={AGUA}
            stroke={AGUA_TRACO}
            strokeWidth="1.2"
            strokeLinejoin="round"
        />
    );
}

function Estrelinha({ x, y, s = 1, cor = '#FFD84A' }: { x: number; y: number; s?: number; cor?: string }) {
    return (
        <path
            transform={`translate(${x} ${y}) scale(${s})`}
            d="M0 -5L1.3 -1.3L5 0L1.3 1.3L0 5L-1.3 1.3L-5 0L-1.3 -1.3Z"
            fill={cor}
            stroke={CONTORNO}
            strokeWidth="0.9"
            strokeLinejoin="round"
        />
    );
}

function Um({ tipo, p }: { tipo: Extra; p: PontosExtras }) {
    const [cx, cy] = p.canto;
    switch (tipo) {
        case 'rubor':
            return (
                <g opacity="0.7">
                    {[p.olhoE, p.olhoD].map(([x, y], i) => (
                        <g key={i} transform={`translate(${x + (i === 0 ? -3 : 3)} ${y + 8})`}>
                            <ellipse rx="5" ry="2.8" fill={RUBOR} />
                            <path d="M-2.6 -1L-3.6 1.2M0 -1L-1 1.2M2.6 -1L1.6 1.2" stroke="#C83A4A" strokeWidth="0.9" strokeLinecap="round" />
                        </g>
                    ))}
                </g>
            );
        case 'gota':
            return <Gota x={p.tempora[0]} y={p.tempora[1]} s={1.1} />;
        case 'suor':
            return (
                <g>
                    <Gota x={p.tempora[0]} y={p.tempora[1]} s={1.1} />
                    <Gota x={p.tempora[0] - p.larguraCabeca - 2} y={p.tempora[1] + 2} s={0.9} />
                    <Gota x={p.testa[0] + 9} y={p.testa[1] - 6} s={0.8} />
                </g>
            );
        case 'lagrima':
            return (
                <g>
                    {[p.olhoE, p.olhoD].map(([x, y], i) => (
                        <path
                            key={i}
                            d={`M${x - 1.6} ${y + 4}Q${x - 2.6} ${y + 12} ${x - 1} ${y + 15}Q${x + 1.6} ${y + 12} ${x + 1.4} ${y + 4}Z`}
                            fill={AGUA}
                            stroke={AGUA_TRACO}
                            strokeWidth="1"
                        />
                    ))}
                </g>
            );
        case 'zzz':
            return (
                <g fill="none" stroke={PAPEL} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={`M${cx - 6} ${cy + 8}h5l-5 5h5`} />
                    <path d={`M${cx} ${cy - 1}h7l-7 7h7`} />
                    <path d={`M${cx + 6} ${cy - 13}h9l-9 9h9`} />
                </g>
            );
        case 'brilho':
            return (
                <g>
                    <Estrelinha x={cx - 12} y={cy - 4} s={1.2} />
                    <Estrelinha x={p.testa[0] - p.larguraCabeca - 4} y={p.testa[1] - 2} s={0.9} />
                    <Estrelinha x={cx + 10} y={cy + 10} s={0.7} />
                </g>
            );
        case 'raiva':
            return (
                <g transform={`translate(${p.testa[0] + 13} ${p.testa[1] - 4})`} stroke="#E0413A" strokeWidth="2.4" fill="none" strokeLinecap="round">
                    <path d="M-5 -1.5Q-1.5 -1.5 -1.5 -5M1.5 -5Q1.5 -1.5 5 -1.5M5 1.5Q1.5 1.5 1.5 5M-1.5 5Q-1.5 1.5 -5 1.5" />
                </g>
            );
        case 'interrogacao':
            return (
                <g transform={`translate(${cx + 4} ${cy})`}>
                    <path d="M-4.6 -5Q-4.6 -10.5 0.6 -10.5Q5.8 -10.5 5.8 -5.6Q5.8 -1.6 0.6 0V3.2" fill="none" stroke={CONTORNO} strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M-4.6 -5Q-4.6 -10.5 0.6 -10.5Q5.8 -10.5 5.8 -5.6Q5.8 -1.6 0.6 0V3.2" fill="none" stroke={AMBAR} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="0.6" cy="9" r="2.6" fill={AMBAR} stroke={CONTORNO} strokeWidth="1.2" />
                </g>
            );
        case 'exclamacao':
            return (
                <g transform={`translate(${cx + 4} ${cy})`}>
                    <path d="M0 -11V2" stroke={CONTORNO} strokeWidth="6.4" strokeLinecap="round" />
                    <path d="M0 -11V2" stroke={AMBAR} strokeWidth="4" strokeLinecap="round" />
                    <circle cy="8.6" r="2.7" fill={AMBAR} stroke={CONTORNO} strokeWidth="1.2" />
                </g>
            );
        case 'choque': {
            const [tx, ty] = p.testa;
            const w = p.larguraCabeca;
            return (
                <g stroke={PAPEL} strokeWidth="2" strokeLinecap="round">
                    <path d={`M${tx - w - 6} ${ty - 2}l-6 -4M${tx - w - 7} ${ty + 6}h-7M${tx - w - 6} ${ty + 14}l-6 4`} />
                    <path d={`M${tx + w + 6} ${ty - 2}l6 -4M${tx + w + 7} ${ty + 6}h7M${tx + w + 6} ${ty + 14}l6 4`} />
                </g>
            );
        }
        case 'sombra': {
            const [tx, ty] = p.testa;
            return (
                <g stroke="#5B5F9A" strokeWidth="1.6" strokeLinecap="round" opacity="0.75">
                    <path d={`M${tx - 8} ${ty - 6}V${ty + 2}M${tx - 3} ${ty - 7}V${ty + 3}M${tx + 2} ${ty - 7}V${ty + 3}M${tx + 7} ${ty - 6}V${ty + 2}`} />
                </g>
            );
        }
        case 'olheiras':
            return (
                <g fill="none" stroke="#7A5A8A" strokeWidth="1.3" strokeLinecap="round" opacity="0.7">
                    {[p.olhoE, p.olhoD].map(([x, y], i) => (
                        <path key={i} d={`M${x - 4} ${y + 4.6}Q${x} ${y + 7.4} ${x + 4} ${y + 4.6}`} />
                    ))}
                </g>
            );
        case 'bolha':
            return (
                <g fill={PAPEL} stroke={CONTORNO} strokeWidth="1.1">
                    <circle cx={cx - 6} cy={cy + 10} r="1.6" />
                    <circle cx={cx - 2} cy={cy + 5} r="2.4" />
                    <path
                        d={`M${cx + 2} ${cy - 2}a4.5 4.5 0 0 1 3 -7a5 5 0 0 1 8 -1a4.5 4.5 0 0 1 6 5a4 4 0 0 1 -3 7h-11a4 4 0 0 1 -3 -4z`}
                    />
                    <Estrelinha x={cx + 10.5} y={cy - 3} s={0.55} />
                </g>
            );
        case 'reticencias':
            return (
                <g fill={PAPEL} stroke={CONTORNO} strokeWidth="1">
                    <circle cx={cx - 4} cy={cy + 4} r="2.4" />
                    <circle cx={cx + 3} cy={cy + 4} r="2.4" />
                    <circle cx={cx + 10} cy={cy + 4} r="2.4" />
                </g>
            );
        case 'sopro': {
            const [bx, by] = p.boca;
            return (
                <g fill={PAPEL} stroke={CONTORNO} strokeWidth="1" opacity="0.9">
                    <path d={`M${bx + 10} ${by + 1}a3 3 0 0 1 4 -3a3.4 3.4 0 0 1 6 1a3 3 0 0 1 0 6h-8a3 3 0 0 1 -2 -4z`} />
                    <path d={`M${bx + 22} ${by - 4}h4M${bx + 23} ${by + 4}h4`} fill="none" stroke={PAPEL} strokeWidth="1.6" strokeLinecap="round" />
                </g>
            );
        }
        case 'nota':
            return (
                <g transform={`translate(${cx + 4} ${cy})`}>
                    <path d="M0 4V-9L8 -11V2" fill="none" stroke={CONTORNO} strokeWidth="3.6" strokeLinejoin="round" />
                    <path d="M0 4V-9L8 -11V2" fill="none" stroke={AMBAR} strokeWidth="1.8" strokeLinejoin="round" />
                    <ellipse cx="-2.2" cy="4.4" rx="3" ry="2.3" fill={AMBAR} stroke={CONTORNO} strokeWidth="1" />
                    <ellipse cx="5.8" cy="2.4" rx="3" ry="2.3" fill={AMBAR} stroke={CONTORNO} strokeWidth="1" />
                </g>
            );
    }
}

export default function Extras({ extras, pontos }: { extras: Extra[]; pontos: PontosExtras }) {
    return (
        <g className="ret-extras">
            {extras.map((e) => (
                <g key={e} className={`ret-surge ret-extra-${e}`}>
                    <Um tipo={e} p={pontos} />
                </g>
            ))}
        </g>
    );
}
