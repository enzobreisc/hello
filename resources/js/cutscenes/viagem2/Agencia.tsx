import type { ReactNode } from 'react';

import { PC2000 } from '../abertura/comum/objetos';
import { CaixasDePizza, Desktop, JanelaBisel, Modem, Telefone } from './objetos2000';

/** Onde fica a tela do PC principal da agência, no quadro 1280×800. */
export const TELA_AGENCIA = { x: 520, y: 155, w: 320, h: 250 };

export interface AgenciaProps {
    /** Conteúdo dentro da área de trabalho do PC principal (janelas). */
    tela: ReactNode;
    personagens?: ReactNode;
    modemAtivo: boolean;
    conectado: boolean;
    /** A lâmpada pisca (efeito piscar, queda de energia de mentira). */
    lampadaKey?: string | null;
}

/** Agência de sites numa casa velha de São Paulo, agosto de 2000, de madrugada. */
export default function Agencia({ tela, personagens, modemAtivo, conectado, lampadaKey }: AgenciaProps) {
    return (
        <g>
            {/* parede de casa velha (quarto-2000.svg), à noite sob lâmpada incandescente */}
            <rect width="1280" height="520" fill="#6F8F9A" />
            <rect y="330" width="1280" height="190" fill="#C4BCA2" />
            <rect y="324" width="1280" height="8" fill="#4C5276" />
            {/* rachadura e tomada de telefone */}
            <path d="M250 40L262 70L254 96L268 130" fill="none" stroke="#4C5276" strokeWidth="2" opacity="0.6" />
            <rect x="1196" y="420" width="30" height="40" rx="3" fill="#E8E3D3" />
            <rect x="1206" y="432" width="10" height="8" fill="#26282B" />

            {/* janela de madrugada com prédios e antena */}
            <g>
                <rect x="988" y="48" width="244" height="244" fill="#F5F0E0" />
                <rect x="1000" y="60" width="220" height="220" fill="#141A3C" />
                <rect x="1020" y="170" width="54" height="110" fill="#3A3F5C" />
                <rect x="1110" y="120" width="60" height="160" fill="#444A6A" />
                <path d="M1140 120V82M1128 94H1152" stroke="#C4C8DC" strokeWidth="3" />
                {[140, 170, 200, 230].map((yy) => (
                    <rect key={yy} className="hp-led" style={{ ['--hp-dur' as string]: `${7 + yy / 40}s`, ['--hp-atraso' as string]: `${-yy / 30}s` }} x="1124" y={yy} width="10" height="8" fill="#FFE08A" />
                ))}
                {[
                    [1030, 90],
                    [1090, 76],
                    [1196, 100],
                ].map(([sx, sy]) => (
                    <circle key={sx} cx={sx} cy={sy} r="2" fill="#FFFFFF" />
                ))}
                <rect x="1106" y="60" width="8" height="220" fill="#F5F0E0" />
                <rect x="1000" y="166" width="220" height="8" fill="#F5F0E0" />
                <rect x="978" y="290" width="264" height="12" fill="#EFE9DA" />
            </g>

            {/* pôster emoldurado da BBS (o objeto do efeito "pôster na parede") */}
            <g transform="translate(70 60)">
                <rect width="200" height="250" fill="#4B3626" />
                <rect x="12" y="12" width="176" height="226" fill="#101218" />
                <text x="100" y="78" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="40" fontWeight="700" fill="#5CFF8F">
                    CBBS
                </text>
                <text x="100" y="108" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="14" fill="#F2F0E8">
                    CHICAGO
                </text>
                <text x="100" y="128" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="14" fill="#F2F0E8">
                    16 FEV 1978
                </text>
                <rect x="50" y="150" width="100" height="56" rx="6" fill="#DDDDD6" />
                <rect x="60" y="160" width="80" height="14" rx="7" fill="#A3A39B" />
                {[0, 1, 2, 3].map((i) => (
                    <rect key={i} x={62 + i * 20} y="186" width="12" height="6" fill={i === 1 ? '#FF6B57' : '#5CFF8F'} />
                ))}
            </g>

            {/* estante com o servidor do provedor e a ventoinha girando */}
            <g transform="translate(330 140)">
                <rect x="0" y="0" width="200" height="10" fill="#96724A" />
                <rect x="0" y="180" width="200" height="10" fill="#96724A" />
                <rect x="20" y="10" width="90" height="170" rx="4" fill="#DDDDD6" />
                <rect x="30" y="24" width="70" height="12" fill="#A3A39B" />
                <rect x="30" y="42" width="70" height="12" fill="#A3A39B" />
                <circle cx="65" cy="120" r="26" fill="#77776F" />
                <g transform="translate(65 120)">
                    <g className="hp-gira" style={{ ['--hp-giro' as string]: '0.35s' }}>
                        {[0, 90, 180, 270].map((a) => (
                            <path key={a} d="M0 0L22 -6L20 6z" fill="#26282B" transform={`rotate(${a})`} />
                        ))}
                    </g>
                </g>
                <rect className="hp-led" style={{ ['--hp-dur' as string]: '0.6s' }} x="34" y="160" width="8" height="5" fill="#5CFF8F" />
                <rect x="124" y="110" width="58" height="70" fill="#7A2E5D" />
                <rect x="130" y="118" width="46" height="8" fill="#F2F0E8" />
                <rect x="124" y="70" width="58" height="38" fill="#3D5A80" />
            </g>

            {/* lâmpada pendurada, balançando de leve */}
            <g className="hp-balanca" style={{ ['--hp-pivo' as string]: '760px 0px' }}>
                <rect x="759" y="0" width="2" height="96" fill="#26282B" />
                <rect x="752" y="92" width="16" height="16" fill="#77776F" />
                <g key={lampadaKey ?? 'lampada'} style={lampadaKey ? { animation: 'hp-led .5s steps(1) 2' } : undefined}>
                    {[1, 0.66, 0.4].map((k) => (
                        <circle key={k} cx="760" cy="122" r={170 * k} fill="#FFE3A0" opacity="0.07" />
                    ))}
                    <circle cx="760" cy="122" r="16" fill="#FFE08A" />
                </g>
            </g>

            {personagens}

            {/* mesa comprida (quarto-2000.svg) */}
            <rect y="520" width="1280" height="280" fill="#C39A6B" />
            <rect y="520" width="1280" height="8" fill="#96724A" />
            <rect y="560" width="1280" height="240" fill="#A57F55" />
            {/* cabos de telefone e de rede descendo pela mesa até o chão */}
            <path d="M1140 520C1150 600 1070 640 1090 800" fill="none" stroke="#26282B" strokeWidth="4" />
            <path d="M330 520C350 620 300 690 350 800" fill="none" stroke="#E8E3D3" strokeWidth="4" />
            <path d="M1010 520C1030 590 970 650 1010 800" fill="none" stroke="#26282B" strokeWidth="3" />

            {/* PC principal: o Hello */}
            <PC2000 x={380} y={110} tela={null} />
            <Desktop {...TELA_AGENCIA}>{tela}</Desktop>
            <Modem x={1076} y={458} ativo={modemAtivo} conectado={conectado} />
            <Telefone x={246} y={450} />
            <CaixasDePizza x={14} y={498} />
            {/* caneca h e post-it */}
            <g transform="translate(800 468)">
                <rect x="0" y="0" width="52" height="56" rx="6" fill="#F2F0E8" />
                <path d="M52 12a18 18 0 0 1 0 32" fill="none" stroke="#F2F0E8" strokeWidth="7" />
                <text x="26" y="38" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="24" fontWeight="700" fill="#101218">
                    h
                </text>
            </g>
        </g>
    );
}

/** Janela pequena do Hello na área de trabalho, com as linhas que ele "imprime". */
export function JanelaHello({ linhas, tremendo, x = 540, y = 172 }: { linhas: string[]; tremendo: boolean; x?: number; y?: number }) {
    return (
        <g className={tremendo ? 'hp-tremido' : undefined}>
            <JanelaBisel x={x} y={y} w={280} h={150} titulo="hello">
                <rect x={x + 6} y={y + 26} width={268} height={118} fill="#FFFFFF" />
                {linhas.map((l, i) => (
                    <text key={i} x={x + 14} y={y + 48 + i * 22} fontFamily="'Courier New', monospace" fontSize="17" fill="#101218" xmlSpace="preserve">
                        {l}
                    </text>
                ))}
                <rect className="hp-pisca" x={x + 14 + (linhas[linhas.length - 1] ?? '').length * 10.2} y={y + 34 + (linhas.length - 1) * 22} width="2" height="18" fill="#101218" />
            </JanelaBisel>
        </g>
    );
}
