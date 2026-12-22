/**
 * Olhos, sobrancelhas e boca em vetor. Serve às pessoas e às telas do Hello
 * a partir de 2000 (com outra paleta). Cada peça é desenhada em volta da
 * origem e posicionada por um <g transform> estático; a pose muda por CSS
 * `transform`, que tem transição, e as formas trocadas entram com um "pop".
 */
import type { CSSProperties } from 'react';

import type { Pose, TipoBoca, TipoOlho } from '../emocoes';

export interface PaletaRosto {
    traco: string; // olhos, sobrancelhas e linhas de boca
    branco: string; // branco do olho arregalado
    bocaInterna: string;
    lingua: string;
    brilho: string;
    sobrancelha: string;
    estrela: string;
    pele: string;
    /** Branco atrás do olho-feijão (pessoas): dá leitura em pele escura e a 96 px. */
    esclera?: string;
}

export interface GeometriaRosto {
    olhoE: [number, number];
    olhoD: [number, number];
    boca: [number, number];
    sobrancelhaY: number;
    escala?: number;
}

const OLHOS_QUE_PISCAM: TipoOlho[] = ['ponto', 'arregalado', 'meio', 'estreito'];

function Olho({ tipo, olhar, paleta, lado }: { tipo: TipoOlho; olhar: [number, number]; paleta: PaletaRosto; lado: 'e' | 'd' }) {
    const pupila: CSSProperties = { transform: `translate(${olhar[0] * 0.6}px, ${olhar[1] * 0.6}px)` };
    const tr = paleta.traco;
    switch (tipo) {
        case 'ponto':
            return (
                <>
                    {paleta.esclera && <ellipse rx="4.6" ry="5.4" fill={paleta.esclera} stroke={tr} strokeWidth="1" />}
                    <g className="ret-pupila" style={pupila}>
                    <ellipse rx="3.3" ry="4.3" fill={tr} />
                        <circle cx="-1.1" cy="-1.6" r="1.2" fill={paleta.brilho} />
                    </g>
                </>
            );
        case 'arregalado':
            return (
                <>
                    <ellipse rx="5.2" ry="6" fill={paleta.branco} stroke={tr} strokeWidth="1.4" />
                    <g className="ret-pupila" style={pupila}>
                        <circle r="1.9" fill={tr} />
                    </g>
                </>
            );
        case 'feliz':
            return <path d="M-4.6 1.8Q0 -4.6 4.6 1.8" fill="none" stroke={tr} strokeWidth="2.6" strokeLinecap="round" />;
        case 'fechado':
            return <path d="M-4.6 -0.6Q0 3.8 4.6 -0.6" fill="none" stroke={tr} strokeWidth="2.4" strokeLinecap="round" />;
        case 'meio':
            return (
                <>
                    {paleta.esclera && <path d="M-4.6 -0.4H4.6A4.6 5 0 0 1 -4.6 -0.4Z" fill={paleta.esclera} stroke={tr} strokeWidth="1" />}
                    <g className="ret-pupila" style={{ transform: `translate(${olhar[0] * 0.5}px, 0px)` }}>
                        <path d="M-3.6 -0.2H3.6A3.6 3.8 0 0 1 -3.6 -0.2Z" fill={tr} />
                    </g>
                    <path d="M-4.8 -0.6Q0 -2 4.8 -0.6" fill="none" stroke={tr} strokeWidth="2" strokeLinecap="round" />
                </>
            );
        case 'estreito':
            return (
                <g className="ret-pupila" style={{ transform: `translate(${olhar[0] * 0.4}px, 0px)` }}>
                    <path d="M-4.8 0Q0 -2.8 4.8 0Q0 1.8 -4.8 0Z" fill={tr} stroke={tr} strokeWidth="1" strokeLinejoin="round" />
                </g>
            );
        case 'estrela':
            return (
                <path
                    d="M0 -6.2L1.6 -1.6L6.2 0L1.6 1.6L0 6.2L-1.6 1.6L-6.2 0L-1.6 -1.6Z"
                    fill={paleta.estrela}
                    stroke={tr}
                    strokeWidth="1.1"
                    strokeLinejoin="round"
                />
            );
        case 'piscadela':
            return lado === 'e' ? (
                <g>
                    {paleta.esclera && <ellipse rx="4.6" ry="5.4" fill={paleta.esclera} stroke={tr} strokeWidth="1" />}
                    <ellipse rx="3.3" ry="4.3" fill={tr} />
                    <circle cx="-1.1" cy="-1.6" r="1.2" fill={paleta.brilho} />
                </g>
            ) : (
                <path d="M4.4 -3.4L-3 0L4.4 3.4" fill="none" stroke={tr} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            );
    }
}

/** Boca de fala correspondente a cada boca de pose (alterna com ela quando `falando`). */
export function bocaDeFala(boca: TipoBoca): TipoBoca {
    switch (boca) {
        case 'sorrisao':
            return 'sorriso';
        case 'grito':
            return 'o';
        case 'o':
        case 'bocejo':
            return 'reta';
        case 'sorriso':
        case 'lingua':
            return 'sorrisao';
        case 'triste':
            return 'grito';
        case 'dentes':
            return 'grito';
        default:
            return 'o';
    }
}

export function Boca({ tipo, paleta }: { tipo: TipoBoca; paleta: PaletaRosto }) {
    const tr = paleta.traco;
    const linha = { fill: 'none', stroke: tr, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
    switch (tipo) {
        case 'leve':
            return <path d="M-5 -0.4Q0 3.2 5 -0.4" {...linha} strokeWidth="2.2" />;
        case 'sorriso':
            return <path d="M-7.5 -1.6Q0 6.4 7.5 -1.6" {...linha} strokeWidth="2.6" />;
        case 'sorrisao':
            return (
                <g>
                    <path d="M-8.5 -2.4Q0 -1.2 8.5 -2.4Q7.6 9.6 0 9.6Q-7.6 9.6 -8.5 -2.4Z" fill={paleta.bocaInterna} stroke={tr} strokeWidth="1.6" strokeLinejoin="round" />
                    <path d="M-4.6 7.4Q0 3.6 4.6 7.4Q2.8 9.4 0 9.4Q-2.8 9.4 -4.6 7.4Z" fill={paleta.lingua} />
                    <path d="M-6.8 -1.8H6.8V0.4Q0 1.6 -6.8 0.4Z" fill={paleta.branco} />
                </g>
            );
        case 'reta':
            return <path d="M-5.5 0H5.5" {...linha} strokeWidth="2.4" />;
        case 'triste':
            return <path d="M-6.5 3Q0 -3.4 6.5 3" {...linha} strokeWidth="2.6" />;
        case 'o':
            return <ellipse rx="2.8" ry="3.4" fill={paleta.bocaInterna} stroke={tr} strokeWidth="1.4" />;
        case 'grito':
            return (
                <g>
                    <ellipse cy="1.5" rx="5.6" ry="7.4" fill={paleta.bocaInterna} stroke={tr} strokeWidth="1.6" />
                    <ellipse cy="6" rx="3.4" ry="2" fill={paleta.lingua} />
                </g>
            );
        case 'torta':
            return <path d="M-5.5 1.4Q1 2.6 6.5 -3.2" {...linha} strokeWidth="2.4" />;
        case 'onda':
            return <path d="M-7 1Q-5.25 -1.6 -3.5 1T0 1T3.5 1T7 1" {...linha} strokeWidth="2" />;
        case 'dentes':
            return (
                <g>
                    <rect x="-8" y="-3.4" width="16" height="7.4" rx="2.6" fill={paleta.branco} stroke={tr} strokeWidth="1.5" />
                    <path d="M-8 0.3H8M-4 -3.4V4M0 -3.4V4M4 -3.4V4" stroke={tr} strokeWidth="1" />
                </g>
            );
        case 'lingua':
            return (
                <g>
                    <path d="M0.6 1.6Q0.6 8.6 3.6 8.6Q6.6 8.6 6.6 1.2Z" fill={paleta.lingua} stroke={tr} strokeWidth="1.2" strokeLinejoin="round" />
                    <path d="M-7.5 -1.6Q0 5.6 7.5 -1.6" {...linha} strokeWidth="2.6" />
                </g>
            );
        case 'bocejo':
            return (
                <g>
                    <ellipse cy="1" rx="4.4" ry="6" fill={paleta.bocaInterna} stroke={tr} strokeWidth="1.5" />
                    <ellipse cy="4.6" rx="2.6" ry="1.6" fill={paleta.lingua} />
                </g>
            );
        case 'biquinho':
            return <path d="M2 -3Q5.4 -1.4 2.4 0Q5.4 1.4 2 3" {...linha} strokeWidth="2.2" />;
    }
}

function Sobrancelha({ lado, pose, cor }: { lado: 'e' | 'd'; pose: Pose; cor: string }) {
    const { dy, angulo, assimetria = 0 } = pose.sobrancelha;
    const a = lado === 'e' ? angulo : -angulo;
    const y = dy + (lado === 'd' ? assimetria * 0.5 : 0);
    const rot = lado === 'd' ? a - assimetria * 0.6 : a;
    return (
        <g className="ret-sobrancelha" style={{ transform: `translate(0px, ${y}px) rotate(${rot}deg)` }}>
            <path d="M-5.4 1Q0 -2 5.4 1" fill="none" stroke={cor} strokeWidth="2.8" strokeLinecap="round" />
        </g>
    );
}

export default function Rosto({ pose, paleta, geo, falando }: { pose: Pose; paleta: PaletaRosto; geo: GeometriaRosto; falando: boolean }) {
    const pisca = OLHOS_QUE_PISCAM.includes(pose.olho);
    const fala = bocaDeFala(pose.boca);
    return (
        <g className="ret-rosto">
            {(['e', 'd'] as const).map((lado) => {
                const [x, y] = lado === 'e' ? geo.olhoE : geo.olhoD;
                return (
                    <g key={lado}>
                        <g transform={`translate(${x} ${geo.sobrancelhaY})`}>
                            <Sobrancelha lado={lado} pose={pose} cor={paleta.sobrancelha} />
                        </g>
                        <g transform={`translate(${x} ${y})`}>
                            <g className={pisca ? 'ret-olho ret-pisca' : 'ret-olho'}>
                                <g key={pose.olho} className="ret-surge">
                                    <Olho tipo={pose.olho} olhar={pose.olhar} paleta={paleta} lado={lado} />
                                </g>
                            </g>
                        </g>
                    </g>
                );
            })}
            <g transform={`translate(${geo.boca[0]} ${geo.boca[1]})`}>
                <g className="ret-boca-a">
                    <g key={pose.boca} className="ret-surge">
                        <Boca tipo={pose.boca} paleta={paleta} />
                    </g>
                </g>
                {falando && (
                    <g className="ret-boca-b" aria-hidden="true">
                        <Boca tipo={fala} paleta={paleta} />
                    </g>
                )}
            </g>
        </g>
    );
}
