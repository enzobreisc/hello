/**
 * Hello, o PC falante. A tela é o rosto, desenhado na `cor` do Hello, que é a
 * cor da extensão da época (tokens --hello-ext-*). Por isso a época vem da cor:
 * o roteiro de cada viagem dá ao Hello a cor da máquina daquele ano.
 *
 * Gabinetes e monitores seguem design/svg/pc-<ano>.svg; o fundo da tela segue
 * --hello-cena-<ano>-boot-bg. Em 1985 e 1989 o rosto é de blocos (tela de texto);
 * de 2000 em diante, vetor.
 */
import type { ReactNode } from 'react';

import type { Pose, TipoBoca, TipoOlho } from '../emocoes';
import { CONTORNO, misturar } from '../cores';
import Rosto, { bocaDeFala, type GeometriaRosto, type PaletaRosto } from './Rosto';

export type EpocaHello = 1985 | 1989 | 2000 | 2005 | 2015 | 2026;

/** Cor do Hello em cada arquivo de docs/dialogos → ano da máquina. */
export const EPOCA_POR_COR: Record<string, EpocaHello> = {
    '#5CFF8F': 1985,
    '#C9C6BC': 1989,
    '#8AA6FF': 2000,
    '#FF9A5C': 2005,
    '#FFD84A': 2015,
    '#B79CFF': 2026,
};

export function epocaDoHello(cor: string): EpocaHello {
    return EPOCA_POR_COR[cor.toUpperCase()] ?? 2026;
}

const FUNDO_TELA: Record<EpocaHello, string> = {
    1985: '#07130B',
    1989: '#0B0D12',
    2000: '#10243A',
    2005: '#0C0F14',
    2015: '#16191F',
    2026: '#14161D',
};

const C = { stroke: CONTORNO, strokeWidth: 1.4, strokeLinejoin: 'round' as const };

interface Moldura {
    tela: { x: number; y: number; w: number; h: number };
    frente: ReactNode; // gabinete e monitor (antes da tela)
    detalhe?: ReactNode; // barras de título e enfeites dentro da tela (antes do rosto)
}

function moldura(epoca: EpocaHello, cor: string): Moldura {
    switch (epoca) {
        case 1985:
            return {
                tela: { x: 30, y: 22, w: 60, h: 48 },
                frente: (
                    <g>
                        <rect x="10" y="88" width="100" height="30" rx="3" fill="#CDBF98" {...C} />
                        <rect x="60" y="94" width="40" height="5" fill="#4B4433" />
                        <rect x="60" y="104" width="40" height="5" fill="#4B4433" />
                        <rect x="18" y="104" width="7" height="4" fill={cor} />
                        <rect x="42" y="80" width="36" height="9" fill="#A89B76" {...C} />
                        <rect x="16" y="8" width="88" height="74" rx="8" fill="#DCCFA8" {...C} />
                        <rect x="24" y="15" width="72" height="61" rx="9" fill="#2B2A25" />
                    </g>
                ),
                detalhe: <rect className="ret-cursor" x="34" y="62" width="4" height="5" fill={cor} />,
            };
        case 1989:
            return {
                tela: { x: 28, y: 20, w: 64, h: 50 },
                frente: (
                    <g>
                        <rect x="6" y="90" width="108" height="28" rx="3" fill="#D8D2BE" {...C} />
                        <rect x="66" y="96" width="38" height="4" fill="#6B6656" />
                        <rect x="44" y="82" width="32" height="9" fill="#B5AE97" {...C} />
                        <rect x="14" y="6" width="92" height="78" rx="7" fill="#E6E0CD" {...C} />
                        <rect x="21" y="13" width="78" height="64" rx="7" fill="#2B2A25" />
                    </g>
                ),
                detalhe: (
                    <g>
                        <rect x="28" y="20" width="64" height="4" fill="#A8A8A8" />
                        <rect x="28" y="66" width="64" height="4" fill="#A8A8A8" />
                        <rect className="ret-cursor" x="32" y="59" width="4" height="4" fill={cor} />
                    </g>
                ),
            };
        case 2000:
            return {
                tela: { x: 25, y: 17, w: 70, h: 54 },
                frente: (
                    <g>
                        <path d="M26 6H94L104 86H16Z" fill="#DDDDD6" {...C} />
                        <rect x="38" y="86" width="44" height="14" fill="#BFBFB7" {...C} />
                        <rect x="24" y="98" width="72" height="8" rx="2" fill="#BFBFB7" {...C} />
                        <rect x="10" y="4" width="100" height="84" rx="11" fill="#E6E6DF" {...C} />
                        <rect x="19" y="11" width="82" height="66" rx="6" fill="#26282B" />
                        <circle cx="92" cy="82" r="2" fill="#5CD68A" />
                    </g>
                ),
                detalhe: <rect x="25" y="17" width="70" height="6" fill="#7A2E5D" />,
            };
        case 2005:
            return {
                tela: { x: 18, y: 16, w: 84, h: 56 },
                frente: (
                    <g>
                        <rect x="50" y="80" width="20" height="24" fill="#4A4E57" {...C} />
                        <rect x="32" y="102" width="56" height="10" rx="4" fill="#4A4E57" {...C} />
                        <rect x="10" y="8" width="100" height="74" rx="6" fill="#A9AEB7" {...C} />
                        <rect x="14" y="12" width="92" height="64" rx="2" fill="#17191D" />
                        <circle cx="100" cy="79" r="1.6" fill="#5DB4FF" />
                    </g>
                ),
                detalhe: <rect x="18" y="16" width="84" height="6" fill="#2D6CA2" />,
            };
        case 2015:
            return {
                tela: { x: 8, y: 16, w: 104, h: 60 },
                frente: (
                    <g>
                        <rect x="52" y="80" width="16" height="22" fill="#8D929B" {...C} />
                        <rect x="34" y="100" width="52" height="7" rx="3" fill="#A9AEB7" {...C} />
                        <rect x="4" y="12" width="112" height="70" rx="5" fill="#17191D" {...C} />
                    </g>
                ),
                detalhe: <rect x="8" y="16" width="16" height="60" fill="#1B1E25" />,
            };
        case 2026:
            return {
                tela: { x: 4, y: 24, w: 112, h: 50 },
                frente: (
                    <g>
                        <rect x="54" y="78" width="12" height="24" fill="#3B3F4E" {...C} />
                        <rect x="30" y="100" width="60" height="6" rx="3" fill="#3B3F4E" {...C} />
                        <path d="M1 22Q60 14 119 22V78Q60 70 1 78Z" fill="#0B0C10" {...C} />
                    </g>
                ),
                detalhe: (
                    <g>
                        {['#FFB23E', '#6AA8FF', '#B79CFF', '#5CD68A'].map((c, i) => (
                            <circle key={c} cx={12 + i * 6} cy="30" r="1.8" fill={c} />
                        ))}
                    </g>
                ),
            };
    }
}

/* ---------- rosto de blocos (1985, 1989) ---------- */

const OLHOS_BLOCO: Record<TipoOlho, string[]> = {
    ponto: ['.###.', '#####', '#####', '#####', '.###.'],
    arregalado: ['#####', '#...#', '#.#.#', '#...#', '#####'],
    feliz: ['.....', '.###.', '#...#', '.....', '.....'],
    fechado: ['.....', '.....', '#...#', '.###.', '.....'],
    meio: ['.....', '#####', '#####', '.###.', '.....'],
    estreito: ['.....', '.....', '#####', '.###.', '.....'],
    estrela: ['..#..', '.###.', '#####', '.###.', '..#..'],
    piscadela: ['.....', '...##', '.##..', '...##', '.....'],
};

const BOCAS_BLOCO: Record<TipoBoca, string[]> = {
    leve: ['.........', '#.......#', '.#######.', '.........'],
    sorriso: ['#.......#', '.#.....#.', '..#####..', '.........'],
    sorrisao: ['#########', '#.......#', '.#.....#.', '..#####..'],
    reta: ['.........', '.#######.', '.........', '.........'],
    triste: ['.........', '..#####..', '.#.....#.', '#.......#'],
    o: ['...###...', '..#...#..', '..#...#..', '...###...'],
    grito: ['..#####..', '.#######.', '.#######.', '..#####..'],
    torta: ['........#', '.......#.', '..#####..', '.........'],
    onda: ['.........', '.#..#..#.', '#.##.##.#', '.........'],
    dentes: ['#########', '#.#.#.#.#', '#########', '.........'],
    lingua: ['#.......#', '.#######.', '....##...', '....##...'],
    bocejo: ['...###...', '..#####..', '..#####..', '...###...'],
    biquinho: ['....##...', '...#.....', '....##...', '.........'],
};

function Blocos({ mapa, x, y, px, cor, espelho = false }: { mapa: string[]; x: number; y: number; px: number; cor: string; espelho?: boolean }) {
    const rects: ReactNode[] = [];
    mapa.forEach((linha, j) => {
        const l = espelho ? [...linha].reverse().join('') : linha;
        [...l].forEach((c, i) => {
            if (c === '#') {
                rects.push(<rect key={`${i}-${j}`} x={x + i * px} y={y + j * px} width={px} height={px} fill={cor} />);
            }
        });
    });
    return <g shapeRendering="crispEdges">{rects}</g>;
}

function sobrancelhaBloco(angulo: number): string[] {
    if (angulo > 6) return ['###...', '...###'];
    if (angulo < -6) return ['...###', '###...'];
    return ['......', '######'];
}

function RostoBlocos({ pose, cor, falando }: { pose: Pose; cor: string; falando: boolean }) {
    const px = 2;
    const ox = Math.sign(pose.olhar[0]) * px;
    const oy = Math.sign(pose.olhar[1]) * px;
    const { dy, angulo, assimetria = 0 } = pose.sobrancelha;
    const sy = 32 + Math.round(dy / 2) * px;
    const sb = sobrancelhaBloco(angulo);
    const sbD = sobrancelhaBloco(angulo - assimetria);
    const olhoD = pose.olho === 'piscadela' ? OLHOS_BLOCO.piscadela : OLHOS_BLOCO[pose.olho];
    const olhoE = pose.olho === 'piscadela' ? OLHOS_BLOCO.ponto : OLHOS_BLOCO[pose.olho];
    return (
        <g className="ret-rosto">
            <g className="ret-sobrancelha">
                <Blocos mapa={sb} x={42} y={sy} px={px} cor={cor} />
                <Blocos mapa={sbD} x={66} y={sy + Math.round(assimetria / 2) * px} px={px} cor={cor} espelho />
            </g>
            <g className="ret-olho ret-pisca-bloco">
                <g key={pose.olho} className="ret-surge">
                    <Blocos mapa={olhoE} x={43 + ox} y={38 + oy} px={px} cor={cor} />
                    <Blocos mapa={olhoD} x={67 + ox} y={38 + oy} px={px} cor={cor} />
                </g>
            </g>
            <g className="ret-boca-a">
                <g key={pose.boca} className="ret-surge">
                    <Blocos mapa={BOCAS_BLOCO[pose.boca]} x={51} y={53} px={px} cor={cor} />
                </g>
            </g>
            {falando && (
                <g className="ret-boca-b" aria-hidden="true">
                    <Blocos mapa={BOCAS_BLOCO[bocaDeFala(pose.boca)]} x={51} y={53} px={px} cor={cor} />
                </g>
            )}
        </g>
    );
}

/* ---------- Hello ---------- */

export const GEO_HELLO: GeometriaRosto = { olhoE: [48, 44], olhoD: [72, 44], boca: [60, 57], sobrancelhaY: 35 };

export default function Hello({ pose, cor, falando, clipId }: { pose: Pose; cor: string; falando: boolean; clipId: string }) {
    const epoca = epocaDoHello(cor);
    const m = moldura(epoca, cor);
    const fundo = FUNDO_TELA[epoca];
    const { x, y, w, h } = m.tela;
    const paleta: PaletaRosto = {
        traco: cor,
        branco: fundo,
        bocaInterna: cor,
        lingua: misturar(cor, fundo, 0.55),
        brilho: fundo,
        sobrancelha: cor,
        estrela: cor,
        pele: fundo,
    };
    const blocos = epoca === 1985 || epoca === 1989;
    return (
        <g className={`ret-hello ret-hello-${epoca}`}>
            {m.frente}
            <clipPath id={clipId}>
                <rect x={x} y={y} width={w} height={h} />
            </clipPath>
            <rect x={x} y={y} width={w} height={h} fill={fundo} />
            <g clipPath={`url(#${clipId})`}>
                {m.detalhe}
                {blocos ? <RostoBlocos pose={pose} cor={cor} falando={falando} /> : <Rosto pose={pose} paleta={paleta} geo={GEO_HELLO} falando={falando} />}
                {/* brilho do vidro */}
                <path d={`M${x + 3} ${y + h * 0.5}Q${x + 3} ${y + 3} ${x + w * 0.35} ${y + 3}`} fill="none" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="2.4" strokeLinecap="round" />
            </g>
        </g>
    );
}
