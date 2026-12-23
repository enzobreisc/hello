/**
 * Objetos de cena redesenhados a partir de design/svg (pc-1985, pc-1989, pc-2000, caderno-1984,
 * caixa-1984, quarto-*). Cada um desenha em coordenadas locais; posicione com x/y.
 * Cores só das paletas de época (docs/identidade.md).
 */
import type { ReactNode } from 'react';

interface Pos {
    x: number;
    y: number;
    escala?: number;
}

const tr = ({ x, y, escala = 1 }: Pos) => `translate(${x} ${y})${escala !== 1 ? ` scale(${escala})` : ''}`;

/** Retângulo da tela dentro de cada PC (coordenadas locais do PC). */
export const TELA_1985 = { x: 97, y: 36, w: 226, h: 176 };
export const TELA_1989 = { x: 100, y: 38, w: 280, h: 220 };
export const TELA_2000 = { x: 140, y: 45, w: 320, h: 250 };

/** PC nacional de 1985 (pc-1985.svg): monitor bege sobre o gabinete com dois drives. */
export function PC1985({ tela, led = true, ...p }: Pos & { tela?: ReactNode; led?: boolean }) {
    return (
        <g transform={tr(p)}>
            <rect x="0" y="276" width="420" height="88" rx="4" fill="#CDBF98" />
            <rect x="230" y="294" width="170" height="14" fill="#4B4433" />
            <rect x="230" y="322" width="170" height="14" fill="#4B4433" />
            <rect x="300" y="298" width="30" height="6" fill="#2B2A25" />
            <rect x="22" y="324" width="22" height="12" fill={led ? '#5CFF8F' : '#3AA65B'} opacity={led ? 1 : 0.4} />
            <rect x="130" y="258" width="160" height="18" fill="#A89B76" />
            <rect x="50" y="0" width="320" height="258" rx="10" fill="#DCCFA8" />
            <rect x="85" y="24" width="250" height="200" rx="12" fill="#2B2A25" />
            <rect x="97" y="36" width="226" height="176" rx="8" fill="#07130B" />
            {tela}
            <rect x="300" y="234" width="20" height="10" rx="2" fill="#A89B76" />
        </g>
    );
}

export function Teclado({ cor = '#CDBF98', tecla = '#F0E7C8', largura = 370, ...p }: Pos & { cor?: string; tecla?: string; largura?: number }) {
    const n = Math.floor((largura - 20) / 25);
    return (
        <g transform={tr(p)}>
            <rect x="0" y="0" width={largura} height="46" rx="5" fill={cor} />
            {[8, 19, 30].map((ty) =>
                Array.from({ length: n }, (_, i) => <rect key={`${ty}-${i}`} x={10 + i * 25} y={ty} width="22" height="8" rx="1" fill={tecla} />),
            )}
        </g>
    );
}

/** PC de 1989 (pc-1989.svg): monitor maior, gabinete baixo com drive de 5¼. */
export function PC1989({ tela, led = true, ...p }: Pos & { tela?: ReactNode; led?: boolean }) {
    return (
        <g transform={tr(p)}>
            <rect x="0" y="320" width="480" height="68" rx="4" fill="#D8D2BE" />
            <rect x="290" y="336" width="160" height="12" fill="#6B6656" />
            <rect x="290" y="356" width="160" height="12" fill="#6B6656" />
            <rect x="24" y="348" width="60" height="8" fill="#8B8470" />
            <rect x="100" y="350" width="10" height="6" fill={led ? '#55FF55' : '#6B6656'} />
            <rect x="160" y="300" width="160" height="20" fill="#B5AE97" />
            <rect x="55" y="0" width="370" height="300" rx="10" fill="#E6E0CD" />
            <rect x="86" y="26" width="308" height="244" rx="10" fill="#2B2A25" />
            <rect x="100" y="38" width="280" height="220" fill="#0B0D12" />
            {tela}
        </g>
    );
}

/** PC de 2000 (pc-2000.svg): CRT grande, torre e caixinha de som. */
export function PC2000({ tela, ...p }: Pos & { tela?: ReactNode }) {
    return (
        <g transform={tr(p)}>
            <rect x="560" y="110" width="130" height="300" rx="6" fill="#DDDDD6" />
            <rect x="576" y="130" width="98" height="18" fill="#A3A39B" />
            <rect x="576" y="158" width="98" height="18" fill="#A3A39B" />
            <circle cx="625" cy="220" r="12" fill="#8A8A82" />
            <rect x="590" y="350" width="70" height="5" fill="#A3A39B" />
            <rect x="590" y="363" width="70" height="5" fill="#A3A39B" />
            <rect x="590" y="376" width="70" height="5" fill="#A3A39B" />
            <rect x="230" y="340" width="140" height="70" fill="#BFBFB7" />
            <rect x="85" y="0" width="430" height="345" rx="14" fill="#E6E6DF" />
            <rect x="124" y="30" width="352" height="280" rx="8" fill="#26282B" />
            <rect x="140" y="45" width="320" height="250" fill="#101218" />
            {tela}
            <rect x="20" y="280" width="46" height="130" rx="4" fill="#DDDDD6" />
            <circle cx="43" cy="325" r="15" fill="#77776F" />
            <circle cx="43" cy="372" r="18" fill="#77776F" />
        </g>
    );
}

/** Relógio de parede (quarto-*.svg). Ângulos em graus a partir das 12h. */
export function Relogio({ horas, minutos, segundos, ...p }: Pos & { horas: number; minutos: number; segundos?: number }) {
    const aH = ((horas % 12) + minutos / 60) * 30;
    const aM = minutos * 6;
    return (
        <g transform={tr(p)}>
            <circle r="64" fill="#EFE9DA" />
            <circle r="54" fill="#FFFFFF" />
            {Array.from({ length: 12 }, (_, i) => (
                <rect key={i} x="-2" y="-48" width="4" height="10" fill="#101218" transform={`rotate(${i * 30})`} />
            ))}
            <rect x="-3" y="-30" width="6" height="34" rx="3" fill="#101218" transform={`rotate(${aH})`} />
            <rect x="-2" y="-44" width="4" height="48" rx="2" fill="#101218" transform={`rotate(${aM})`} />
            {segundos !== undefined && <rect x="-1" y="-46" width="2" height="54" fill="#D9533B" transform={`rotate(${segundos * 6})`} />}
            <circle r="5" fill="#101218" />
        </g>
    );
}

/** Relógio de parede com ponteiro dos segundos em CSS (micro-animação sem re-render). */
export function RelogioVivo({ horas, minutos, ...p }: Pos & { horas: number; minutos: number }) {
    return (
        <g transform={tr(p)}>
            <Relogio x={0} y={0} horas={horas} minutos={minutos} />
            <g className="hp-gira" style={{ ['--hp-giro' as string]: '60s', animationTimingFunction: 'steps(60)' }}>
                <circle r="54" fill="none" />
                <rect x="-1" y="-46" width="2" height="54" fill="#D9533B" />
            </g>
            <circle r="4" fill="#D9533B" />
        </g>
    );
}

/** Janela com moldura clara (quarto-*.svg); `ceu` é a cor do vidro, `cidade` desenha prédios. */
export function Janela({ w = 200, h = 230, ceu, cidade = false, estrelas = false, children, ...p }: Pos & { w?: number; h?: number; ceu: string; cidade?: boolean; estrelas?: boolean; children?: ReactNode }) {
    return (
        <g transform={tr(p)}>
            <rect x="-12" y="-12" width={w + 24} height={h + 24} fill="#F5F0E0" />
            <rect x="0" y="0" width={w} height={h} fill={ceu} style={{ transition: 'fill 1.2s' }} />
            {estrelas &&
                [
                    [24, 30],
                    [70, 52],
                    [130, 24],
                    [160, 70],
                    [40, 96],
                    [110, 110],
                ].map(([sx, sy], i) => <circle key={i} cx={(sx! / 200) * w} cy={(sy! / 230) * h} r="2.2" fill="#FFFFFF" />)}
            {cidade && (
                <g>
                    <rect x={w * 0.05} y={h * 0.6} width={w * 0.22} height={h * 0.4} fill="#3A3F5C" />
                    <path d={`M${w * 0.03} ${h * 0.6}L${w * 0.16} ${h * 0.5}L${w * 0.29} ${h * 0.6}z`} fill="#5E3B32" />
                    <rect x={w * 0.13} y={h * 0.66} width="12" height="12" fill="#FFE08A" />
                    <rect x={w * 0.6} y={h * 0.45} width={w * 0.2} height={h * 0.55} fill="#444A6A" />
                    {[0.5, 0.6, 0.7, 0.8].map((f) => (
                        <rect key={f} x={w * 0.66} y={h * f} width="8" height="6" fill="#FFE08A" />
                    ))}
                </g>
            )}
            {children}
            <rect x={w / 2 - 4} y="0" width="8" height={h} fill="#F5F0E0" />
            <rect x="0" y={h / 2 - 4} width={w} height="8" fill="#F5F0E0" />
            <rect x="-22" y={h + 10} width={w + 44} height="12" fill="#EFE9DA" />
        </g>
    );
}

/** Caderno espiral aberto (caderno-1984.svg), com linhas escritas à mão em tinta azul. */
export function Caderno({ linhas, w = 220, h = 150, ...p }: Pos & { linhas: string[]; w?: number; h?: number }) {
    const pauta = Math.floor((h - 24) / 16);
    return (
        <g transform={tr(p)}>
            <rect x="0" y="0" width={w} height={h} rx="3" fill="#FBF7EA" />
            {Array.from({ length: pauta }, (_, i) => (
                <rect key={i} x="10" y={22 + i * 16} width={w - 20} height="1" fill="#A9BEDD" />
            ))}
            <rect x="18" y="0" width="2" height={h} fill="#E08A7A" />
            {Array.from({ length: Math.floor(h / 22) }, (_, i) => (
                <circle key={i} cx="9" cy={14 + i * 22} r="3" fill="#8A5A34" />
            ))}
            <g fontFamily="'IBM Plex Mono', monospace" fontSize="12" fontWeight="700" fill="#2F4A7D">
                {linhas.map((l, i) => (
                    <text key={i} x="26" y={19 + i * 16} xmlSpace="preserve">
                        {l}
                    </text>
                ))}
            </g>
        </g>
    );
}

/** Caixa do PC com FRÁGIL (caixa-1984.svg). `abertura` 0..1 abre as abas. */
export function CaixaFragil({ abertura = 0, ...p }: Pos & { abertura?: number }) {
    const a = Math.min(1, Math.max(0, abertura));
    return (
        <g transform={tr(p)}>
            <rect x="0" y="30" width="376" height="244" rx="3" fill="#C08F56" />
            <rect x="0" y="30" width="376" height="16" fill="#A87843" />
            <rect x="170" y="30" width="36" height="244" fill="#D8B27C" opacity={1 - a} />
            <g transform={`translate(0 30) scale(1 ${1 - a * 2})`}>
                <path d="M0 0L-40 -30H148L188 0z" fill="#D3A369" />
            </g>
            <g transform={`translate(376 30) scale(1 ${1 - a * 2})`}>
                <path d="M0 0L40 -30H-148L-188 0z" fill="#D3A369" />
            </g>
            <g fontFamily="'IBM Plex Mono', monospace" fontWeight="700" fill="#6B4322">
                <text x="24" y="136" fontSize="26">
                    FRÁGIL
                </text>
                <text x="24" y="166" fontSize="19">
                    INDÚSTRIA
                </text>
                <text x="24" y="188" fontSize="19">
                    BRASILEIRA
                </text>
            </g>
            <path d="M272 174V104M256 120L272 102L288 120M320 174V104M304 120L320 102L336 120" fill="none" stroke="#6B4322" strokeWidth="7" />
            <rect x="248" y="182" width="96" height="6" fill="#6B4322" />
        </g>
    );
}

/** Plástico-bolha: grade de bolhas; `estouradas` (0..1) some com parte delas. */
export function PlasticoBolha({ w, h, estouradas = 0, ...p }: Pos & { w: number; h: number; estouradas?: number }) {
    const bolhas: ReactNode[] = [];
    let k = 0;
    for (let yy = 8; yy < h; yy += 16) {
        for (let xx = 8 + ((yy / 16) % 2) * 8; xx < w; xx += 16) {
            k++;
            const some = ((k * 37) % 100) / 100 < estouradas;
            bolhas.push(<circle key={k} cx={xx} cy={yy} r={some ? 2 : 6} fill="#FFFFFF" opacity={some ? 0.2 : 0.5} />);
        }
    }
    return (
        <g transform={tr(p)} opacity="0.85">
            <rect width={w} height={h} rx="6" fill="#DDEBF2" opacity="0.35" />
            {bolhas}
        </g>
    );
}

/** Disquete de 5¼ com etiqueta escrita à mão. `giro` em graus gira o miolo. */
export function Disquete525({ etiqueta, giro = 0, cor = '#2B2A25', ...p }: Pos & { etiqueta: string; giro?: number; cor?: string }) {
    return (
        <g transform={tr(p)}>
            <rect x="-100" y="-100" width="200" height="200" rx="4" fill={cor} />
            <g transform={`rotate(${giro})`}>
                <circle r="34" fill="#6B6656" />
                <circle r="16" fill="#101218" />
                <rect x="-4" y="-30" width="8" height="10" fill="#D8D2BE" />
            </g>
            <circle r="18" fill="none" stroke="#D8D2BE" strokeWidth="3" />
            <rect x="-14" y="44" width="28" height="56" rx="12" fill="#101218" />
            <rect x="-78" y="-88" width="156" height="40" fill="#F5F0E0" />
            <rect x="-78" y="-88" width="156" height="8" fill="#E8785A" />
            {/* etiqueta longa ("hello.c, NÃO FORMATAR") é apertada para caber no adesivo */}
            <text x="-70" y="-60" fontFamily="'IBM Plex Mono', monospace" fontSize="13" fontWeight="700" fill="#2F4A7D" {...(etiqueta.length > 17 ? { textLength: 140, lengthAdjust: 'spacingAndGlyphs' } : {})}>
                {etiqueta}
            </text>
            <rect x="94" y="-80" width="6" height="14" fill="#EFE9DA" />
        </g>
    );
}

/** Rádio de pilha com antena. `tocando` faz ondas saírem do alto-falante. */
export function Radio({ tocando = false, ponteiro = 0.4, ...p }: Pos & { tocando?: boolean; ponteiro?: number }) {
    return (
        <g transform={tr(p)}>
            <path d="M118 6L168 -84" stroke="#B5AE97" strokeWidth="4" strokeLinecap="round" />
            <circle cx="168" cy="-84" r="4" fill="#B5AE97" />
            <rect x="0" y="0" width="150" height="86" rx="10" fill="#7D2F3A" />
            <rect x="10" y="12" width="70" height="62" rx="6" fill="#4B3626" />
            {[22, 34, 46, 58].map((yy) => (
                <rect key={yy} x="16" y={yy} width="58" height="4" fill="#2B2A25" />
            ))}
            <rect x="88" y="14" width="52" height="22" rx="2" fill="#F5F0E0" />
            <rect x="94" y="22" width="40" height="2" fill="#8B8470" />
            <rect className="hp-ponteiro" x={92 + ponteiro * 40} y="16" width="3" height="18" fill="#D9533B" />
            <circle cx="104" cy="58" r="11" fill="#D8D2BE" />
            <circle cx="130" cy="58" r="8" fill="#D8D2BE" />
            {tocando &&
                [0, 0.5, 1].map((d) => (
                    <path
                        key={d}
                        className="hp-onda"
                        style={{ ['--hp-atraso' as string]: `${d}s` }}
                        d="M-6 20Q-26 43 -6 66"
                        fill="none"
                        stroke="#F5F0E0"
                        strokeWidth="3"
                        transform="scale(-1 1) translate(10 0)"
                    />
                ))}
        </g>
    );
}

/** Pilha de revistas com listagem (sem marca real). */
export function Revistas({ preco, ...p }: Pos & { preco?: string }) {
    const cores = ['#2F4A7D', '#D9533B', '#F5F0E0', '#3E7D4A', '#E8785A'];
    return (
        <g transform={tr(p)}>
            {cores.map((c, i) => (
                <rect key={i} x={(i % 2) * 6 - 3} y={-i * 12} width="150" height="12" rx="2" fill={c} />
            ))}
            <g transform="translate(-6 -88) rotate(-4)">
                <rect width="160" height="28" rx="2" fill="#F5F0E0" />
                <rect x="8" y="6" width="80" height="5" fill="#2B2A25" />
                <rect x="8" y="15" width="110" height="3" fill="#8B8470" />
                <rect x="8" y="21" width="96" height="3" fill="#8B8470" />
            </g>
            {preco && (
                <g transform="translate(96 -92) rotate(6)">
                    <rect width="86" height="26" rx="3" fill="#FFE08A" />
                    <text x="43" y="18" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="13" fontWeight="700" fill="#101218">
                        {preco}
                    </text>
                </g>
            )}
        </g>
    );
}

/** Ventilador de teto (1989): pás giram em CSS. */
export function VentiladorTeto({ ligado = true, ...p }: Pos & { ligado?: boolean }) {
    return (
        <g transform={tr(p)}>
            <rect x="-4" y="0" width="8" height="46" fill="#6B6656" />
            <g transform="translate(0 52) scale(1 0.28)">
                <g className={ligado ? 'hp-gira' : undefined} style={{ ['--hp-giro' as string]: '0.9s' }}>
                    {[0, 120, 240].map((a) => (
                        <rect key={a} x="-10" y="-170" width="20" height="150" rx="10" fill="#7D6140" transform={`rotate(${a})`} />
                    ))}
                    <circle r="26" fill="#B5AE97" />
                </g>
            </g>
            <rect x="-22" y="44" width="44" height="18" rx="6" fill="#8B8470" />
        </g>
    );
}

/** Folhinha de calendário de parede. */
export function Calendario({ mes, ano, ...p }: Pos & { mes: string; ano: number | string }) {
    return (
        <g transform={tr(p)}>
            <rect x="0" y="0" width="110" height="130" fill="#F5F0E0" />
            <rect x="0" y="0" width="110" height="34" fill="#D9533B" />
            <text x="55" y="25" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="18" fontWeight="700" fill="#F5F0E0">
                {mes}
            </text>
            <text x="55" y="78" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="30" fontWeight="700" fill="#101218">
                {ano}
            </text>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <rect key={i} x={10 + i * 13.5} y="96" width="9" height="6" fill="#8B8470" />
            ))}
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <rect key={`b${i}`} x={10 + i * 13.5} y="110" width="9" height="6" fill="#8B8470" />
            ))}
        </g>
    );
}

/** Caneca com h (quarto-*.svg). */
export function Caneca(p: Pos) {
    return (
        <g transform={tr(p)}>
            <rect x="0" y="0" width="52" height="56" rx="6" fill="#F2F0E8" />
            <path d="M52 12a18 18 0 0 1 0 32" fill="none" stroke="#F2F0E8" strokeWidth="7" />
            <text x="26" y="38" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="24" fontWeight="700" fill="#101218">
                h
            </text>
        </g>
    );
}

/** Vasinho de planta (quarto-*.svg); `folhas` cresce com os anos. */
export function Planta({ folhas = 2, ...p }: Pos & { folhas?: number }) {
    return (
        <g transform={tr(p)}>
            <path d="M0 0H44L38 40H6z" fill="#B65A3A" />
            <rect x="20" y={-10 - folhas * 14} width="4" height={10 + folhas * 14} fill="#3E7D4A" />
            {Array.from({ length: folhas }, (_, i) => (
                <ellipse key={i} cx={i % 2 ? 36 : 8} cy={-14 - i * 14} rx="18" ry="7" fill={i % 2 ? '#62B26F' : '#4F9A5C'} transform={`rotate(${i % 2 ? -20 : 20} ${i % 2 ? 36 : 8} ${-14 - i * 14})`} />
            ))}
        </g>
    );
}

/** Caixa de disquetes de 5¼ em pé, com as etiquetas aparecendo por cima. */
export function CaixaDeDisquetes({ etiquetas, ...p }: Pos & { etiquetas: string[] }) {
    return (
        <g transform={tr(p)}>
            {etiquetas.map((e, i) => (
                <g key={e} transform={`translate(${14 + i * 22} ${-6 + (i % 2) * 6}) rotate(${(i - 2) * 3})`}>
                    <rect x="0" y="0" width="96" height="96" rx="2" fill="#2B2A25" />
                    <rect x="6" y="6" width="84" height="22" fill="#F5F0E0" />
                    <rect x="6" y="6" width="84" height="5" fill={['#E8785A', '#2F4A7D', '#3E7D4A', '#FFB23E', '#7D2F3A'][i % 5]} />
                    <text x="10" y="24" fontFamily="'IBM Plex Mono', monospace" fontSize="10" fontWeight="700" fill="#2F4A7D">
                        {e}
                    </text>
                </g>
            ))}
            <rect x="0" y="40" width={40 + etiquetas.length * 22 + 80} height="62" rx="3" fill="#7D6140" />
            <rect x="0" y="40" width={40 + etiquetas.length * 22 + 80} height="8" fill="#A7865E" />
            <text x="14" y="82" fontFamily="'IBM Plex Mono', monospace" fontSize="14" fontWeight="700" fill="#F5F0E0">
                DISQUETES 5¼
            </text>
        </g>
    );
}
