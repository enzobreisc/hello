import type { ReactNode } from 'react';

import { semente } from './tempo';
import { Calendario, Caneca, PC1985, PC1989, PlasticoBolha, Radio, RelogioVivo, Revistas, Teclado, VentiladorTeto } from './objetos';

export type LuzDoLab = 'manha' | 'chuva' | 'tarde' | 'fim';

/** Onde fica a tela do PC no quadro 1280×800, por ano. */
export const TELA_LAB = {
    1985: { x: 757, y: 192, w: 226, h: 176 },
    1989: { x: 700, y: 170, w: 280, h: 220 },
} as const;

const CEU: Record<LuzDoLab, string> = {
    manha: '#A9BEDD',
    chuva: '#444A6A',
    tarde: '#EC9258',
    fim: '#E8785A',
};

export interface LaboratorioProps {
    ano: 1985 | 1989;
    luz: LuzDoLab;
    /** Conteúdo da tela do PC, em coordenadas do quadro (use TELA_LAB). */
    tela: ReactNode;
    /** Personagens, desenhados entre a parede e a bancada. */
    personagens?: ReactNode;
    /** Coisas por cima da bancada (caderno, disquetes). */
    naMesa?: ReactNode;
    plastico?: boolean;
    quadro?: string;
    precoRevista?: string;
    radioTocando?: boolean;
    hora: [number, number];
    mes?: string;
    pcLigado?: boolean;
    /** Luz apagada (0..1): escurece tudo menos a tela, que passa a iluminar a bancada. */
    breu?: number;
    /** Some com o PC (o XT sai de cena). */
    semPC?: boolean;
    /** Ano na folhinha, quando difere do ano do laboratório (passagem de tempo). */
    anoCalendario?: number;
    /** Cor do céu, quando a cena anima dia e noite. */
    ceu?: string;
}

const poeira = (() => {
    const r = semente(7);
    return Array.from({ length: 16 }, () => ({ x: 120 + r() * 420, y: 160 + r() * 330, d: 10 + r() * 12, a: r() * -10, dx: (r() - 0.3) * 60, dy: -20 - r() * 50 }));
})();

const chuva = (() => {
    const r = semente(11);
    return Array.from({ length: 34 }, () => ({ x: r() * 440, y: r() * 300, d: 0.4 + r() * 0.35, a: r() * -1 }));
})();

const gotas = (() => {
    const r = semente(19);
    return Array.from({ length: 9 }, () => ({ x: 10 + r() * 420, y: 10 + r() * 120, d: 4 + r() * 5, a: r() * -6 }));
})();

/** Laboratório do departamento (abertura chegada, viagem 1 e viagem 2 saída). */
export default function Laboratorio({ ano, luz, tela, personagens, naMesa, plastico, quadro, precoRevista, radioTocando, hora, mes, pcLigado = true, breu = 0, semPC = false, anoCalendario, ceu }: LaboratorioProps) {
    const quente = luz === 'manha' || luz === 'tarde' || luz === 'fim';
    const corFeixe = luz === 'manha' ? '#FFF4D6' : '#FFE3A0';
    const janelas = ano === 1985 ? [60, 330] : [60];
    return (
        <g>
            {/* parede */}
            <rect width="1280" height="560" fill={ano === 1985 ? '#D8D2BE' : '#E6E0CD'} />
            {ano === 1989 &&
                Array.from({ length: 20 }, (_, i) => <rect key={i} x={i * 64 + 20} y="0" width="22" height="400" fill="#DCCFA8" opacity="0.5" />)}
            <rect y="400" width="1280" height="120" fill={ano === 1985 ? '#7D6140' : '#C4BEA6'} />
            <rect y="396" width="1280" height="8" fill={ano === 1985 ? '#4B3626' : '#B5AE97'} />

            {/* janelas altas */}
            {janelas.map((jx) => (
                <g key={jx}>
                    <rect x={jx - 12} y="48" width="244" height="324" fill="#F5F0E0" />
                    <rect x={jx} y="60" width="220" height="300" fill={ceu ?? CEU[luz]} />
                    {luz !== 'chuva' && (
                        <g>
                            <rect x={jx + 20} y="250" width="50" height="110" fill="#3A3F5C" opacity={luz === 'manha' ? 0.55 : 0.9} />
                            <rect x={jx + 130} y="210" width="60" height="150" fill="#444A6A" opacity={luz === 'manha' ? 0.55 : 0.9} />
                            {luz === 'manha' && jx === janelas[janelas.length - 1] && <circle cx={jx + 160} cy="110" r="26" fill="#FFF4D6" />}
                            {luz !== 'manha' && <circle cx={jx + 80} cy="200" r="34" fill="#FFD98A" />}
                        </g>
                    )}
                    {luz === 'chuva' && (
                        <g>
                            <rect x={jx + 30} y="230" width="60" height="130" fill="#2B2740" />
                            <rect x={jx + 130} y="190" width="60" height="170" fill="#3A3F5C" />
                            <clipPath id={`hp-chuva-${jx}`}>
                                <rect x={jx} y="60" width="220" height="300" />
                            </clipPath>
                            <g clipPath={`url(#hp-chuva-${jx})`}>
                                {chuva.map((c, i) => (
                                    <rect
                                        key={i}
                                        className="hp-chuva"
                                        style={{ ['--hp-dur' as string]: `${c.d}s`, ['--hp-atraso' as string]: `${c.a}s` }}
                                        x={jx + (c.x % 230)}
                                        y={40 + c.y * 0.3}
                                        width="2"
                                        height="22"
                                        fill="#A9BEDD"
                                        opacity="0.55"
                                        transform="rotate(8)"
                                    />
                                ))}
                                {gotas.map((g, i) => (
                                    <circle
                                        key={i}
                                        className="hp-gota"
                                        style={{ ['--hp-dur' as string]: `${g.d}s`, ['--hp-atraso' as string]: `${g.a}s` }}
                                        cx={jx + (g.x % 220)}
                                        cy={70 + g.y}
                                        r="4"
                                        fill="#C4C8DC"
                                        opacity="0.8"
                                    />
                                ))}
                            </g>
                        </g>
                    )}
                    <rect x={jx + 106} y="60" width="8" height="300" fill="#F5F0E0" />
                    <rect x={jx} y="150" width="220" height="8" fill="#F5F0E0" />
                    <rect x={jx - 22} y="370" width="264" height="12" fill="#EFE9DA" />
                </g>
            ))}

            {/* quadro-negro (1989) */}
            {ano === 1989 && (
                <g>
                    <rect x="318" y="78" width="300" height="214" fill="#7D6140" />
                    <rect x="330" y="90" width="276" height="190" fill="#2F5A40" />
                    <text x="350" y="160" fontFamily="'IBM Plex Mono', monospace" fontSize="34" fill="#F5F0E0" opacity="0.92">
                        {quadro ?? ''}
                    </text>
                    <text x="350" y="206" fontFamily="'IBM Plex Mono', monospace" fontSize="18" fill="#F5F0E0" opacity="0.4">
                        p = realloc(p, n);
                    </text>
                    <text x="350" y="236" fontFamily="'IBM Plex Mono', monospace" fontSize="18" fill="#F5F0E0" opacity="0.3">
                        if (!p) ...
                    </text>
                    <rect x="330" y="280" width="276" height="10" fill="#7D6140" />
                    <rect x="360" y="278" width="26" height="6" fill="#F5F0E0" />
                </g>
            )}

            <RelogioVivo x={1170} y={150} horas={hora[0]} minutos={hora[1]} escala={0.8} />
            {mes && <Calendario x={1020} y={96} mes={mes} ano={anoCalendario ?? ano} escala={0.8} />}
            {ano === 1989 && <VentiladorTeto x={640} y={-6} />}

            {/* feixes de luz e poeira */}
            {quente && (
                <g style={{ mixBlendMode: 'screen' }}>
                    {janelas.map((jx) => (
                        <path key={jx} d={`M${jx} 60H${jx + 220}L${jx + 520} 560H${jx + 230}z`} fill={corFeixe} opacity={luz === 'fim' ? 0.1 : 0.16} />
                    ))}
                    {poeira.map((p, i) => (
                        <circle
                            key={i}
                            className="hp-poeira"
                            style={{ ['--hp-dur' as string]: `${p.d}s`, ['--hp-atraso' as string]: `${p.a}s`, ['--hp-dx' as string]: `${p.dx}px`, ['--hp-dy' as string]: `${p.dy}px` }}
                            cx={p.x + (p.y - 160) * 0.5}
                            cy={p.y}
                            r="2.2"
                            fill="#FFF4D6"
                        />
                    ))}
                </g>
            )}

            {personagens}

            {/* bancada de fórmica */}
            <rect y="520" width="1280" height="44" fill="#DCCFA8" />
            <rect y="564" width="1280" height="236" fill="#B5AE97" />
            <rect y="560" width="1280" height="6" fill="#8B8470" />
            {/* portas do armário da bancada */}
            {Array.from({ length: 8 }, (_, i) => (
                <g key={i}>
                    <rect x={i * 160 + 6} y="580" width="148" height="200" fill="#C4BEA6" />
                    <rect x={i * 160 + (i % 2 ? 18 : 130)} y="660" width="8" height="34" rx="3" fill="#8B8470" />
                </g>
            ))}
            <rect y="780" width="1280" height="20" fill="#6B6656" />

            {!semPC && (ano === 1985 ? <PC1985 x={660} y={156} led={pcLigado} /> : <PC1989 x={600} y={132} led={pcLigado} />)}
            {ano === 1985 ? <Teclado x={685} y={532} escala={1} /> : <Teclado x={640} y={530} cor="#D8D2BE" tecla="#F5F0E0" largura={400} />}
            {plastico && (
                <g>
                    <PlasticoBolha x={720} y={142} w={150} h={24} estouradas={0.3} />
                    <PlasticoBolha x={1000} y={514} w={190} h={74} estouradas={0.45} />
                </g>
            )}
            <Revistas x={ano === 1985 ? 480 : 420} y={548} preco={precoRevista} />
            <Radio x={ano === 1985 ? 300 : 110} y={284} tocando={radioTocando} />
            <Caneca x={1160} y={500} />
            {naMesa}
            <rect className="hp-luz" width="1280" height="800" fill="#05060A" opacity={breu * 0.82} />
            {!semPC && tela}
            {breu > 0 && !semPC && (
                <g opacity={breu} style={{ transition: 'opacity .9s' }}>
                    {[1, 0.7, 0.45].map((k) => (
                        <ellipse key={k} cx={TELA_LAB[ano].x + TELA_LAB[ano].w / 2} cy={TELA_LAB[ano].y + TELA_LAB[ano].h} rx={320 * k} ry={220 * k} fill={ano === 1985 ? '#5CFF8F' : '#8AA6FF'} opacity="0.05" />
                    ))}
                </g>
            )}
        </g>
    );
}
