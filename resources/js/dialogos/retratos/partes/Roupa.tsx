/**
 * Pescoço e busto. A roupa é sempre pintada com a `cor` do personagem; o
 * modelo (gola, estampa, paletó…) vem do catálogo.
 */
import type { ReactNode } from 'react';

import { CONTORNO, PAPEL, TINTA, clarear, escurecer } from '../cores';
import type { Aparencia } from '../personagens';

const C = { stroke: CONTORNO, strokeWidth: 1.4, strokeLinejoin: 'round' as const };

export const TORSO_ADULTO = 'M6 122C8 100 20 89 40 87Q60 95 80 87C100 89 112 100 114 122Z';
export const TORSO_CRIANCA = 'M18 122C20 104 30 93 46 91Q60 97 74 91C90 93 100 104 102 122Z';
const TORSO_OMBREIRA = 'M4 122C3 98 10 86 36 86Q60 95 84 86C110 86 117 98 116 122Z';

export function torsoDe(ap: Aparencia): string {
    if (ap.idade === 'crianca') {
        return TORSO_CRIANCA;
    }
    return ap.roupa === 'blusa_ombreira' ? TORSO_OMBREIRA : TORSO_ADULTO;
}

export function Pescoco({ ap, sombra }: { ap: Aparencia; sombra: string }) {
    return (
        <g>
            <rect x="51" y="66" width="18" height="30" rx="6" fill={ap.pele} {...C} />
            <path d="M52 74Q60 80 68 74V78Q60 84 52 78Z" fill={sombra} />
        </g>
    );
}

/** Atrás da cabeça: capuz e gola de moletom. */
export function RoupaTras({ ap, cor }: { ap: Aparencia; cor: string }) {
    if (ap.roupa === 'moletom_capuz') {
        return <path d="M30 96Q26 70 44 66H76Q94 70 90 96Z" fill={escurecer(cor, 0.18)} {...C} />;
    }
    return null;
}

export default function Roupa({ ap, cor, clipId }: { ap: Aparencia; cor: string; clipId: string }) {
    const torso = torsoDe(ap);
    const escura = escurecer(cor, 0.28);
    const clara = clarear(cor, 0.45);
    let detalhe: ReactNode = null;
    let decote: ReactNode = <path d="M48 89Q60 99 72 89" fill="none" stroke={CONTORNO} strokeWidth="1.4" />;

    switch (ap.roupa) {
        case 'blusa_ombreira':
            detalhe = (
                <g>
                    <path d="M14 96Q22 88 34 88M106 96Q98 88 86 88" fill="none" stroke={escura} strokeWidth="1.6" strokeLinecap="round" />
                    {[0, 1, 2, 3, 4, 5, 6].map((i) => {
                        const t = i / 6;
                        const x = 48 + 24 * t;
                        const y = 93 + Math.sin(t * Math.PI) * 6;
                        return <circle key={i} cx={x} cy={y} r="1.6" fill={PAPEL} stroke={CONTORNO} strokeWidth="0.6" />;
                    })}
                </g>
            );
            break;
        case 'camisa_bolso':
            decote = (
                <g>
                    <path d="M46 88L60 108L74 88Z" fill={ap.pele} {...C} />
                    <path d="M46 88L52 100L58 92L60 108M74 88L68 100L62 92L60 108" fill={clara} {...C} />
                </g>
            );
            detalhe = (
                <g>
                    <rect x="74" y="104" width="13" height="11" rx="1.5" fill={escurecer(cor, 0.12)} {...C} />
                    <path d="M78 106V98" stroke={CONTORNO} strokeWidth="3.4" strokeLinecap="round" />
                    <path d="M78 106V98" stroke="#2F4A7D" strokeWidth="1.8" strokeLinecap="round" />
                </g>
            );
            break;
        case 'camiseta_gola':
            decote = <path d="M47 88Q60 101 73 88" fill="none" stroke={PAPEL} strokeWidth="3.4" />;
            detalhe = <path d="M8 112Q12 104 16 100M112 112Q108 104 104 100" stroke={PAPEL} strokeWidth="3" fill="none" />;
            break;
        case 'blusa_gola_grande':
            detalhe = (
                <path d="M40 87Q60 95 80 87L86 92Q80 104 66 102L60 98L54 102Q40 104 34 92Z" fill={PAPEL} {...C} />
            );
            decote = null;
            break;
        case 'terno_gravata':
            decote = (
                <g>
                    <path d="M46 88L60 116L74 88Z" fill={PAPEL} {...C} />
                    <path d="M57 92H63L64 96L61 116H59L56 96Z" fill="#7A2E2E" {...C} />
                    <path d="M46 88L56 112L50 96L44 98ZM74 88L64 112L70 96L76 98Z" fill={escura} {...C} />
                </g>
            );
            break;
        case 'camiseta_ondas':
            detalhe = (
                <g fill="none" stroke={TINTA} strokeWidth="2.2" strokeLinecap="round">
                    <circle cx="60" cy="110" r="2.2" fill={TINTA} />
                    <path d="M54 106Q51 110 54 114M66 106Q69 110 66 114M50 103Q45 110 50 117M70 103Q75 110 70 117" />
                </g>
            );
            break;
        case 'baby_look':
            decote = <path d="M44 88Q60 106 76 88" fill={escura} {...C} />;
            break;
        case 'cardiga':
            decote = (
                <g>
                    <path d="M46 88L60 104L74 88Z" fill={ap.pele} />
                    <path d="M50 92Q60 100 70 92L66 122H54Z" fill={PAPEL} {...C} />
                    <path d="M44 88L56 122M76 88L64 122" stroke={CONTORNO} strokeWidth="1.4" />
                </g>
            );
            detalhe = (
                <g fill={escura} stroke={CONTORNO} strokeWidth="0.7">
                    <circle cx="53" cy="110" r="1.6" />
                    <circle cx="51" cy="118" r="1.6" />
                </g>
            );
            break;
        case 'camiseta_pinguim':
            detalhe = (
                <g transform="translate(60 108)" stroke={CONTORNO} strokeWidth="1">
                    <ellipse rx="6.4" ry="8" fill={TINTA} />
                    <ellipse cy="2" rx="4.2" ry="5.6" fill={PAPEL} />
                    <circle cx="-2" cy="-4.4" r="1" fill={PAPEL} stroke="none" />
                    <circle cx="2" cy="-4.4" r="1" fill={PAPEL} stroke="none" />
                    <path d="M-1.6 -2.6H1.6L0 -0.6Z" fill="#FFB23E" />
                </g>
            );
            break;
        case 'moletom_cordao':
            decote = <path d="M44 88Q60 104 76 88" fill="none" stroke={escura} strokeWidth="5" strokeLinecap="round" />;
            detalhe = <path d="M54 98V114M66 98V114" stroke={PAPEL} strokeWidth="1.8" strokeLinecap="round" />;
            break;
        case 'camisa_xadrez':
            decote = (
                <g>
                    <path d="M48 88L60 100L72 88Z" fill={ap.pele} {...C} />
                    <path d="M46 88L52 99L60 100M74 88L68 99L60 100" fill={escura} {...C} />
                </g>
            );
            detalhe = (
                <g clipPath={`url(#${clipId})`} opacity="0.55">
                    {[18, 34, 50, 70, 86, 102].map((x) => (
                        <rect key={`v${x}`} x={x} y="84" width="5" height="40" fill={escurecer(cor, 0.45)} />
                    ))}
                    {[98, 112].map((y) => (
                        <rect key={`h${y}`} x="0" y={y} width="120" height="5" fill={escurecer(cor, 0.45)} />
                    ))}
                </g>
            );
            break;
        case 'gola_alta':
            decote = (
                <g>
                    <path d="M49 76H71V92Q60 96 49 92Z" fill={cor} {...C} />
                    <path d="M53 78V92M57 78V94M61 78V94M65 78V93M69 78V92" stroke={escura} strokeWidth="0.9" />
                </g>
            );
            break;
        case 'moletom_capuz':
            decote = <path d="M42 88Q60 106 78 88" fill="none" stroke={escurecer(cor, 0.18)} strokeWidth="5" strokeLinecap="round" />;
            detalhe = <path d="M55 100L53 116M65 100L67 116" stroke={PAPEL} strokeWidth="1.8" strokeLinecap="round" />;
            break;
        case 'camiseta_estrela':
            detalhe = (
                <path
                    transform="translate(60 110) scale(1.3)"
                    d="M0 -6L1.8 -2L6 -1.8L2.8 1L3.8 5.6L0 3.2L-3.8 5.6L-2.8 1L-6 -1.8L-1.8 -2Z"
                    fill={PAPEL}
                    {...C}
                    strokeWidth="1"
                />
            );
            break;
        default:
            break;
    }

    return (
        <g>
            <clipPath id={clipId}>
                <path d={torso} />
            </clipPath>
            <path d={torso} fill={cor} {...C} />
            {detalhe}
            {decote}
        </g>
    );
}
