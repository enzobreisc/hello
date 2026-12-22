import type { ReactNode } from 'react';

/**
 * Personagem em silhueta chapada, no mesmo traço de design/svg/dev-*.svg
 * (ombro arredondado, cabeça oval, orelhas, cabelo em bloco). Origem: centro da base do tronco.
 */
export type Cabelo = 'curto' | 'coque' | 'chapeu' | 'liso' | 'careca' | 'rabo' | 'cacheado';

export interface FiguraProps {
    x: number;
    y: number;
    escala?: number;
    roupa: string;
    pele?: string;
    cabelo?: Cabelo;
    corCabelo?: string;
    frente?: boolean;
    oculos?: boolean;
    bigode?: boolean;
    listras?: string;
    falando?: boolean;
    /** Espelha na horizontal (de perfil para o outro lado). */
    espelhar?: boolean;
    id?: string;
    children?: ReactNode;
}

const TRONCO = 'M-138 0Q-140 -204 -54 -232H54Q140 -204 138 0z';

export default function Figura({
    x,
    y,
    escala = 1,
    roupa,
    pele = '#C98F6B',
    cabelo = 'curto',
    corCabelo = '#4A2E1C',
    frente = false,
    oculos = false,
    bigode = false,
    listras,
    falando = false,
    espelhar = false,
    id = 'f',
    children,
}: FiguraProps) {
    const clip = `hp-tronco-${id}`;
    return (
        <g transform={`translate(${x} ${y}) scale(${espelhar ? -escala : escala} ${escala})`} aria-hidden="true">
            <g className={falando ? 'hp-fala' : 'hp-respira'}>
                {cabelo === 'liso' || cabelo === 'rabo' ? (
                    <path d={cabelo === 'liso' ? 'M-58 -330Q-62 -230 -40 -200H40Q62 -230 58 -330z' : 'M40 -360Q96 -330 70 -250Q60 -300 34 -320z'} fill={corCabelo} />
                ) : null}
                <path d={TRONCO} fill={roupa} />
                {listras && (
                    <>
                        <clipPath id={clip}>
                            <path d={TRONCO} />
                        </clipPath>
                        <g clipPath={`url(#${clip})`}>
                            {[44, 74, 104, 134, 164].map((d) => (
                                <rect key={d} x="-150" y={-232 + d} width="300" height="11" fill={listras} />
                            ))}
                        </g>
                    </>
                )}
                <rect x="-22" y="-285" width="44" height="62" rx="10" fill={pele} />
                <circle cx="-50" cy="-322" r="12" fill={pele} />
                <circle cx="50" cy="-322" r="12" fill={pele} />
                <ellipse cx="0" cy="-328" rx="50" ry="58" fill={pele} />
                {cabelo === 'curto' && <path d="M-52 -308Q-60 -396 0 -398Q60 -396 52 -308Q36 -350 0 -352Q-36 -350 -52 -308z" fill={corCabelo} />}
                {cabelo === 'coque' && (
                    <>
                        <path d="M-54 -300Q-62 -396 0 -398Q62 -396 54 -300Q44 -360 0 -364Q-44 -360 -54 -300z" fill={corCabelo} />
                        <circle cx="0" cy="-402" r="24" fill={corCabelo} />
                    </>
                )}
                {cabelo === 'liso' && <path d="M-56 -300Q-62 -398 0 -398Q62 -398 56 -300Q50 -356 0 -360Q-50 -356 -56 -300z" fill={corCabelo} />}
                {cabelo === 'rabo' && <path d="M-52 -310Q-60 -398 0 -398Q60 -398 52 -310Q40 -356 0 -358Q-40 -356 -52 -310z" fill={corCabelo} />}
                {cabelo === 'careca' && (
                    <>
                        <path d="M-56 -300Q-58 -346 -40 -360L-34 -330Q-44 -320 -46 -298z" fill={corCabelo} />
                        <path d="M56 -300Q58 -346 40 -360L34 -330Q44 -320 46 -298z" fill={corCabelo} />
                    </>
                )}
                {cabelo === 'cacheado' && (
                    <g fill={corCabelo}>
                        {[-48, -24, 0, 24, 48, -40, 40, -56, 56].map((dx, i) => (
                            <circle key={i} cx={dx} cy={-372 - (Math.abs(dx) < 30 ? 22 : i > 6 ? -26 : 4)} r="26" />
                        ))}
                    </g>
                )}
                {cabelo === 'chapeu' && (
                    <>
                        <rect x="-82" y="-368" width="164" height="12" rx="6" fill={corCabelo} />
                        <path d="M-46 -366Q-48 -414 0 -418Q48 -414 46 -366z" fill={corCabelo} />
                        <rect x="-46" y="-380" width="92" height="8" fill="#2B2A25" />
                    </>
                )}
                {frente && (
                    <g>
                        <circle cx="-18" cy="-330" r="4.5" fill="#101218" />
                        <circle cx="18" cy="-330" r="4.5" fill="#101218" />
                        {oculos && (
                            <g fill="none" stroke="#101218" strokeWidth="4">
                                <rect x="-36" y="-344" width="30" height="26" rx="6" />
                                <rect x="6" y="-344" width="30" height="26" rx="6" />
                                <path d="M-6 -332H6" />
                            </g>
                        )}
                        {bigode && <path d="M-22 -302Q0 -316 22 -302Q10 -296 0 -300Q-10 -296 -22 -302z" fill={corCabelo === '#C9C6BC' ? '#8A8780' : corCabelo} />}
                        <path d={falando ? 'M-10 -292Q0 -282 10 -292' : 'M-10 -292H10'} fill="none" stroke="#101218" strokeWidth="3.5" strokeLinecap="round" />
                    </g>
                )}
                {!frente && oculos && <path d="M-54 -330H-44M44 -330H54" stroke="#101218" strokeWidth="4" />}
                {children}
            </g>
        </g>
    );
}
