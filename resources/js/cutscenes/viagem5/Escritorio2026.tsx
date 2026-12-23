import { useLayoutEffect, useRef, type ReactNode } from 'react';

import devBruto from '../../../../design/svg/dev-2026.svg?raw';
import quartoBruto from '../../../../design/svg/quarto-2026.svg?raw';
import type { Alvos } from '../comum/Estagio';
import { acertarRelogio, Camada, interiorDoSvg, pintarCeu, prepararQuarto } from '../comum/svg';
import './cenas.css';

const QUARTO = prepararQuarto(quartoBruto);
const DEV = interiorDoSvg(devBruto);
const MONO = '"IBM Plex Mono", ui-monospace, monospace';
const GROTESK = '"Space Grotesk", system-ui, sans-serif';

/** Estados de agente (design/componentes.md, seção 7). */
export const COR_AGENTE = {
    ocioso: '#9AA0B0',
    trabalhando: '#6AA8FF',
    revisao: '#FFB23E',
    aprovado: '#5CD68A',
    problema: '#FF8A7A',
} as const;
export type EstadoDeAgente = keyof typeof COR_AGENTE;

const AGENTES = [
    ['Agente 1', 'fix/login'],
    ['Agente 2', 'test/login'],
    ['Agente 3', 'docs/incidente'],
    ['Agente 4', 'review/login'],
] as const;

export type Luz2026 = 'led' | 'tensa' | 'por-do-sol';
export type Reuniao = 'parou' | 'no-ar' | 'desligada';

/**
 * Escritório do time de produto em dezembro de 2026: monitor ultralargo com a frota
 * de agentes, tela de reunião com o alerta de login, relógio de parede, caneca.
 * Base: quarto-2026.svg. Serve à chegada da viagem 5 e ao Final (17h50 e 18h30).
 */
export default function Escritorio2026({
    alvo,
    helloFala,
    minutos,
    luz,
    reuniao,
    agentes,
    monitor,
    segundos = true,
    lia = false,
    estante,
    camadas,
    devNaFrente = false,
    extras,
}: {
    alvo?: Alvos['alvo'];
    helloFala: boolean;
    /** Hora do relógio de parede, em minutos desde 0h. */
    minutos: number;
    luz: Luz2026;
    reuniao: Reuniao;
    agentes: EstadoDeAgente[];
    /** Conteúdo da área de terminal do monitor (coordenadas da tela: 300..980 × 300..505). */
    monitor: ReactNode;
    segundos?: boolean;
    lia?: boolean;
    /** Estante do fundo (as seis molduras do Final), no lugar da tela de reunião. */
    estante?: ReactNode;
    /** Faixas de outras épocas na parede, por trás de tudo o que é de 2026 (Final). */
    camadas?: ReactNode;
    /** O palco desenha o dev por cima das pessoas da conversa (DevDe2026); aqui ele não aparece. */
    devNaFrente?: boolean;
    /** Detalhes que o palco acrescenta à sala (post-its, planta, calendário), entre a parede e o dev. */
    extras?: ReactNode;
}) {
    const raiz = useRef<SVGGElement>(null);
    useLayoutEffect(() => {
        acertarRelogio(raiz.current, minutos);
        pintarCeu(raiz.current, luz === 'por-do-sol' ? '#F08A4B' : luz === 'tensa' ? '#C9839B' : '#9C7FC4');
    }, [minutos, luz]);
    const hh = `${Math.floor(minutos / 60)}:${String(minutos % 60).padStart(2, '0')}`;

    return (
        <g ref={raiz}>
            <Camada svg={QUARTO} />
            {camadas}
            <defs>
                <linearGradient id="e26-led" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#F4F2FA" stopOpacity={0.42} />
                    <stop offset="1" stopColor="#F4F2FA" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="e26-sol" x1="0" y1="0" x2="1" y2="0.6">
                    <stop offset="0" stopColor="#FFB060" stopOpacity={0.7} />
                    <stop offset="1" stopColor="#FFB060" stopOpacity={0} />
                </linearGradient>
                <radialGradient id="e26-tela">
                    <stop offset="0" stopColor="#B79CFF" stopOpacity={0.5} />
                    <stop offset="1" stopColor="#B79CFF" stopOpacity={0} />
                </radialGradient>
            </defs>

            {/* janela: sol baixo no fim do dia */}
            {luz === 'por-do-sol' && <circle cx={196} cy={300} r={26} fill="#FFD08A" />}

            {/* painéis de LED no teto */}
            {[180, 640, 1100].map((x) => (
                <g key={x} aria-hidden="true">
                    <rect x={x - 90} y={0} width={180} height={8} fill="#F4F2FA" opacity={luz === 'por-do-sol' ? 0.35 : 1} />
                    {luz !== 'por-do-sol' && <path d={`M${x - 90} 8h180l90 260H${x - 180}z`} fill="url(#e26-led)" style={{ mixBlendMode: 'screen' }} />}
                </g>
            ))}

            {/* tela de reunião com o alerta de login, ou a estante das molduras */}
            {estante ?? (
                <g ref={alvo?.('reuniao')} aria-hidden="true">
                    <rect x={268} y={34} width={214} height={130} rx={6} fill="#0D0F14" stroke="#3B3F4E" strokeWidth={5} />
                    <rect x={360} y={164} width={30} height={10} fill="#3B3F4E" />
                    {reuniao !== 'desligada' && (
                        <g>
                            {[0, 1, 2, 3].map((i) => (
                                <g key={i}>
                                    <rect x={278 + (i % 2) * 52} y={44 + Math.floor(i / 2) * 42} width={48} height={38} rx={4} fill="#1C1F28" />
                                    <circle cx={302 + (i % 2) * 52} cy={58 + Math.floor(i / 2) * 42} r={8} fill={['#E8A0D8', '#9BD07A', '#F28E8E', '#7AD0E0'][i]} />
                                    <path d={`M${290 + (i % 2) * 52} ${80 + Math.floor(i / 2) * 42}q12 -12 24 0`} fill={['#E8A0D8', '#9BD07A', '#F28E8E', '#7AD0E0'][i]} />
                                </g>
                            ))}
                            <rect
                                x={384}
                                y={44}
                                width={88}
                                height={80}
                                rx={4}
                                fill={reuniao === 'parou' ? '#43222A' : '#1D3B2C'}
                                className={reuniao === 'parou' ? 'pp-respira' : undefined}
                                style={{ animationDuration: '1.4s' }}
                            />
                            <text x={428} y={78} textAnchor="middle" fontFamily={GROTESK} fontWeight={700} fontSize={15} fill={reuniao === 'parou' ? '#FF8A7A' : '#5CD68A'}>
                                login
                            </text>
                            <text x={428} y={100} textAnchor="middle" fontFamily={GROTESK} fontWeight={700} fontSize={15} fill={reuniao === 'parou' ? '#FF8A7A' : '#5CD68A'}>
                                {reuniao === 'parou' ? 'parou' : 'no ar'}
                            </text>
                            <text x={278} y={154} fontFamily={MONO} fontSize={13} fill="#B9BCC8">
                                cliente · 18:00
                            </text>
                        </g>
                    )}
                </g>
            )}

            {/* luz do pôr do sol entrando pela janela */}
            {luz === 'por-do-sol' && (
                <g pointerEvents="none">
                    <rect width={1280} height={800} fill="#FF9A5C" opacity={0.2} style={{ mixBlendMode: 'soft-light' }} />
                    <path d="M240 140L1280 380V800H700L240 330z" fill="url(#e26-sol)" style={{ mixBlendMode: 'screen' }} className="pp-respira" />
                </g>
            )}

            {/* monitor ultralargo: barra de agentes e terminal */}
            <g ref={alvo?.('tela')}>
                <rect x={290} y={205} width={700} height={310} fill="#14161D" />
                <rect x={290} y={205} width={700} height={30} fill="#1C1F28" />
                <rect x={300} y={213} width={14} height={14} rx={3} fill="#F2F0E8" />
                <text x={322} y={225} fontFamily={MONO} fontSize={13} fill="#B9BCC8">
                    hello<tspan fill="#B79CFF">.md</tspan> · frota de agentes
                </text>
                <text x={980} y={225} textAnchor="end" fontFamily={MONO} fontSize={13} fill="#B9BCC8" ref={alvo?.('relogio na tela')}>
                    {hh}
                </text>
                {AGENTES.map(([nome, branch], i) => {
                    const estado = agentes[i] ?? 'ocioso';
                    return (
                        <g key={nome}>
                            <rect x={298 + i * 172} y={242} width={164} height={50} rx={6} fill="#1C1F28" />
                            <circle
                                cx={312 + i * 172}
                                cy={258}
                                r={5}
                                fill={COR_AGENTE[estado]}
                                className={estado === 'trabalhando' ? 'pp-pulsa' : undefined}
                                style={{ animationDelay: `${i * 0.3}s` }}
                            />
                            <text x={324 + i * 172} y={262} fontFamily={GROTESK} fontWeight={700} fontSize={13} fill="#E6E8EF">
                                {nome}
                            </text>
                            <text x={308 + i * 172} y={282} fontFamily={MONO} fontSize={12} fill="#9AA0B0">
                                {branch}
                            </text>
                        </g>
                    );
                })}
                <rect x={298} y={298} width={684} height={210} rx={6} fill="#0D0F14" />
                {monitor}
                <rect x={290} y={205} width={700} height={310} fill="url(#e26-tela)" style={{ opacity: helloFala ? 0.55 : 0, transition: 'opacity 0.5s', mixBlendMode: 'screen' }} />
            </g>

            {/* segundos do relógio de parede (o resto do relógio vem do quarto) */}
            {segundos && (
                <g aria-hidden="true" ref={alvo?.('relogio')}>
                    <g className="e26-segundos" style={{ transformOrigin: '1120px 190px', transformBox: 'view-box' }}>
                        <rect x={1119} y={140} width={2} height={58} fill="#C2410C" />
                    </g>
                    <circle cx={1120} cy={190} r={4} fill="#C2410C" />
                </g>
            )}

            {/* caneca com vapor (a mesma do quarto, para poder tremer) */}
            <g ref={alvo?.('caneca')}>
                <g transform="translate(-616 8)">
                    <path d="M1010 620q30 -4 30 20t-30 22" fill="none" stroke="#F2F0E8" strokeWidth={9} />
                    <rect x={948} y={608} width={64} height={68} fill="#F2F0E8" rx={6} />
                    <text x={966} y={654} fontFamily="monospace" fontSize={36} fontWeight={700} fill="#101218">
                        h
                    </text>
                </g>
                <path d="M352 606q-8 -12 0 -24M370 606q8 -14 0 -26" fill="none" stroke="#F4F2FA" strokeWidth={3} strokeLinecap="round" className="pp-vapor" />
            </g>

            {/* caixa de som do Hello, ao lado do monitor */}
            <g ref={alvo?.('caixa de som')} aria-hidden="true">
                <rect x={1010} y={452} width={44} height={74} rx={8} fill="#3B3F4E" />
                <circle cx={1032} cy={500} r={14} fill="#1C1F28" />
                <circle cx={1032} cy={500} r={6} fill="#596072" className={helloFala ? 'pp-pulsa' : undefined} style={{ animationDuration: '0.5s' }} />
                <circle cx={1032} cy={468} r={5} fill="#1C1F28" />
            </g>

            {/* Lia na cadeira alta, balançando as pernas */}
            {lia && (
                <g aria-hidden="true">
                    <rect x={110} y={642} width={140} height={14} rx={6} fill="#596072" />
                    <path d="M126 656l-14 150M234 656l14 150M180 656v150" stroke="#3B3F4E" strokeWidth={8} />
                    <path d="M124 730h112" stroke="#3B3F4E" strokeWidth={5} />
                    <g className="pp-balanca" style={{ transformOrigin: '160px 650px', transformBox: 'view-box' }}>
                        <path d="M160 650l-6 70" stroke="#C98F6B" strokeWidth={14} strokeLinecap="round" />
                        <rect x={142} y={716} width={24} height={12} rx={5} fill="#F2C94C" />
                    </g>
                    <g className="pp-balanca" style={{ transformOrigin: '200px 650px', transformBox: 'view-box', animationDelay: '-0.65s' }}>
                        <path d="M200 650l6 70" stroke="#C98F6B" strokeWidth={14} strokeLinecap="round" />
                        <rect x={196} y={716} width={24} height={12} rx={5} fill="#F2C94C" />
                    </g>
                    <path d="M140 652q-4 -84 40 -92q44 8 40 92z" fill="#F2C94C" />
                    <circle cx={180} cy={530} r={30} fill="#3A2418" />
                    <path d="M206 522q26 10 18 44" fill="none" stroke="#3A2418" strokeWidth={10} strokeLinecap="round" />
                    <circle cx={208} cy={520} r={5} fill="#E8A0D8" />
                </g>
            )}

            {extras}

            {/* dev de cabelo grisalho (na conversa, o palco o desenha por cima das pessoas, com DevDe2026) */}
            {devNaFrente ? null : <DevDe2026 alvo={alvo} />}
        </g>
    );
}

/** O dev de 2026, de cabelo grisalho, de costas. */
export function DevDe2026({ alvo }: { alvo?: (nome: string) => (el: Element | null) => void }) {
    return (
        <g ref={alvo?.('cadeira')}>
            <Camada svg={DEV} />
        </g>
    );
}
