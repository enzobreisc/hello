/**
 * Cabelos. Cada estilo tem uma parte de trás (antes da cabeça) e uma da frente
 * (depois do rosto). Cabeça centrada em (60, 50), topo perto de y = 22.
 */
import type { ReactNode } from 'react';

import { CONTORNO, clarear, misturar } from '../cores';
import type { Aparencia } from '../personagens';

const C = { stroke: CONTORNO, strokeWidth: 1.4, strokeLinejoin: 'round' as const };

/** Nuvem de círculos com contorno só por fora (todas as bordas primeiro, depois os recheios). */
export function Nuvem({ bolas, cor }: { bolas: [number, number, number][]; cor: string }) {
    return (
        <g>
            {bolas.map(([x, y, r], i) => (
                <circle key={`c${i}`} cx={x} cy={y} r={r + 0.7} fill={CONTORNO} />
            ))}
            {bolas.map(([x, y, r], i) => (
                <circle key={`f${i}`} cx={x} cy={y} r={r - 0.7} fill={cor} />
            ))}
        </g>
    );
}

function anel(cx: number, cy: number, r: number, n: number, rb: number, de = 0, ate = 360): [number, number, number][] {
    const bolas: [number, number, number][] = [[cx, cy, r]];
    for (let i = 0; i < n; i++) {
        const a = ((de + ((ate - de) * i) / n) * Math.PI) / 180;
        bolas.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, rb]);
    }
    return bolas;
}

export function CabeloTras({ ap }: { ap: Aparencia }): ReactNode {
    const h = ap.cabelo.cor;
    const d = ap.cabelo.destaque ?? clarear(h, 0.3);
    switch (ap.cabelo.estilo) {
        case 'coque_lapis':
            return (
                <g>
                    <path d="M44 6L76 24" stroke={CONTORNO} strokeWidth="5.4" strokeLinecap="round" />
                    <path d="M44 6L76 24" stroke="#F2C94C" strokeWidth="3" strokeLinecap="round" />
                    <path d="M44 6L47.5 8" stroke="#E88A9A" strokeWidth="3" strokeLinecap="round" />
                    <circle cx="60" cy="18" r="11" fill={h} {...C} />
                    <path d="M52 14Q60 9 68 14" fill="none" stroke={d} strokeWidth="1.6" strokeLinecap="round" />
                </g>
            );
        case 'black_power':
            return <Nuvem cor={h} bolas={anel(60, 40, 30, 14, 9)} />;
        case 'permanente_rabinho':
            return (
                <g>
                    <Nuvem cor={h} bolas={[...anel(96, 36, 6, 7, 5), [90, 38, 4]]} />
                    <ellipse cx="88" cy="38" rx="3" ry="5" fill="#FF5FA2" {...C} />
                    <Nuvem cor={h} bolas={anel(60, 44, 27, 15, 8, 160, 380)} />
                </g>
            );
        case 'penteado_lado':
            return <path d="M34 58Q32 40 40 34H80Q88 40 86 58Z" fill={h} {...C} />;
        case 'rabo_longo':
            return (
                <g>
                    <path d="M82 38Q96 56 90 92" fill="none" stroke={CONTORNO} strokeWidth="12.8" strokeLinecap="round" />
                    <path d="M82 38Q96 56 90 92" fill="none" stroke={h} strokeWidth="10" strokeLinecap="round" />
                    <path d="M34 56Q32 30 60 28Q88 30 86 56Z" fill={h} {...C} />
                </g>
            );
        case 'liso_mechas':
            return (
                <g>
                    <path d="M32 50Q29 18 60 18Q91 18 88 50L93 96H27Z" fill={h} {...C} />
                    <path d="M36 60L33 94M86 60L88 94" stroke={d} strokeWidth="2.2" strokeLinecap="round" />
                </g>
            );
        case 'escova_bob':
            return <path d="M30 62Q22 16 60 14Q98 16 90 62Q92 76 82 78H38Q28 76 30 62Z" fill={h} {...C} />;
        case 'coque_cacheado':
            return <Nuvem cor={h} bolas={anel(60, 14, 9, 9, 5.5)} />;
        case 'coque_samurai':
            return <Nuvem cor={h} bolas={[[60, 19, 7]]} />;
        case 'chanel_mecha':
            return <path d="M33 46Q31 19 60 19Q89 19 87 46L88 76H32Z" fill={h} {...C} />;
        case 'puffs':
            return (
                <g>
                    <Nuvem cor={h} bolas={anel(33, 28, 9, 9, 5)} />
                    <Nuvem cor={h} bolas={anel(87, 28, 9, 9, 5)} />
                </g>
            );
        case 'liso_medio':
            return <path d="M34 58Q30 20 60 20Q90 20 86 58Z" fill={h} {...C} />;
        default:
            return null;
    }
}

export function CabeloFrente({ ap }: { ap: Aparencia }): ReactNode {
    const h = ap.cabelo.cor;
    const d = ap.cabelo.destaque ?? clarear(h, 0.3);
    switch (ap.cabelo.estilo) {
        case 'coque_lapis':
            return (
                <g>
                    <path d="M36 50Q33 22 60 23Q87 22 84 50Q80 34 61 32Q60 28 59 32Q40 34 36 50Z" fill={h} {...C} />
                    <path d="M46 28Q52 25 58 26" fill="none" stroke={d} strokeWidth="2" strokeLinecap="round" />
                </g>
            );
        case 'calvo_lados':
            return (
                <g>
                    <path d="M35 42Q30 52 35 64L41 62Q38 52 41 43Z" fill={h} {...C} />
                    <path d="M85 42Q90 52 85 64L79 62Q82 52 79 43Z" fill={h} {...C} />
                    <ellipse cx="51" cy="31" rx="6" ry="3" fill="#FFFFFF" opacity="0.35" transform="rotate(-20 51 31)" />
                </g>
            );
        case 'black_power':
            return <path d="M36 46Q36 25 60 25Q84 25 84 46Q74 36 60 36Q46 36 36 46Z" fill={h} {...C} />;
        case 'permanente_rabinho':
            return (
                <g>
                    <Nuvem cor={h} bolas={[[40, 34, 7], [49, 28, 7], [59, 26, 7], [69, 28, 7], [79, 33, 7], [36, 44, 5], [84, 43, 5]]} />
                </g>
            );
        case 'penteado_lado':
            return (
                <g>
                    <path d="M35 50Q32 24 56 22Q84 19 86 46Q84 34 74 31Q60 28 44 33Q37 38 35 50Z" fill={h} {...C} />
                    <path d="M44 28Q56 22 74 26" fill="none" stroke={clarear(h, 0.35)} strokeWidth="1.6" strokeLinecap="round" />
                </g>
            );
        case 'rabo_longo':
            return <path d="M35 48Q35 23 60 23Q85 23 85 48Q80 33 60 32Q40 33 35 48Z" fill={h} {...C} />;
        case 'liso_mechas':
            return (
                <g>
                    <path d="M34 54Q33 21 60 20Q87 21 86 54Q83 36 72 31Q58 40 38 40Q36 46 34 54Z" fill={h} {...C} />
                    <path d="M44 26Q52 36 40 40M66 23Q72 28 72 31" fill="none" stroke={d} strokeWidth="2.4" strokeLinecap="round" />
                </g>
            );
        case 'escova_bob':
            return (
                <g>
                    <path d="M33 52Q32 20 60 19Q88 20 87 52Q82 32 64 31Q50 36 33 52Z" fill={h} {...C} />
                    <path d="M46 26Q56 22 68 24" fill="none" stroke={clarear(h, 0.3)} strokeWidth="2" strokeLinecap="round" />
                </g>
            );
        case 'baguncado':
            return (
                <path
                    d="M34 50L32 34L39 36L38 24L46 30L50 17L57 27L64 15L69 27L77 19L78 31L87 28L84 39L87 50Q80 36 60 35Q42 36 34 50Z"
                    fill={h}
                    {...C}
                />
            );
        case 'coque_cacheado':
            return (
                <g>
                    <path d="M36 46Q36 25 60 25Q84 25 84 46Q74 33 60 33Q46 33 36 46Z" fill={h} {...C} />
                    <path d="M44 30q3 -3 6 0M56 27q3 -3 6 0M68 29q3 -3 6 0" fill="none" stroke={clarear(h, 0.3)} strokeWidth="1.3" strokeLinecap="round" />
                </g>
            );
        case 'coque_samurai': {
            const raspado = misturar(h, ap.pele, 0.55);
            return (
                <g>
                    <path d="M35.4 52Q34 42 38 35L42 36Q38.5 43 39.5 52Z" fill={raspado} />
                    <path d="M84.6 52Q86 42 82 35L78 36Q81.5 43 80.5 52Z" fill={raspado} />
                    <path d="M37 40Q38 22 60 22Q82 22 83 40Q74 29 60 29Q46 29 37 40Z" fill={h} {...C} />
                    <path d="M48 26Q60 22 72 26" fill="none" stroke={clarear(h, 0.3)} strokeWidth="1.4" strokeLinecap="round" />
                </g>
            );
        }
        case 'chanel_mecha':
            return (
                <g>
                    <path d="M34 52Q33 21 60 21Q87 21 86 52L86 54Q80 32 54 34Q40 36 34 52Z" fill={h} {...C} />
                    <path d="M72 23Q84 30 86 52" fill="none" stroke={d} strokeWidth="3.2" strokeLinecap="round" />
                </g>
            );
        case 'cacheado_curto':
            return (
                <g>
                    <path d="M35.4 50Q34 40 38 33L42 34Q38.5 42 39.5 50ZM84.6 50Q86 40 82 33L78 34Q81.5 42 80.5 50Z" fill={misturar(h, ap.pele, 0.5)} />
                    <Nuvem cor={h} bolas={[[39, 34, 5.5], [45, 27, 6], [53, 23, 6], [62, 22, 6], [71, 24, 6], [78, 29, 6], [82, 36, 5], [60, 30, 6]]} />
                </g>
            );
        case 'puffs':
            return (
                <g>
                    <path d="M36 46Q36 26 60 26Q84 26 84 46Q76 34 61 33Q60 29 59 33Q44 34 36 46Z" fill={h} {...C} />
                </g>
            );
        case 'curto':
            return <path d="M35 46Q35 22 60 22Q85 22 85 46Q78 32 60 32Q42 32 35 46Z" fill={h} {...C} />;
        case 'liso_medio':
            return <path d="M35 52Q33 21 60 21Q87 21 85 52Q80 36 62 34Q48 38 35 52Z" fill={h} {...C} />;
    }
}
