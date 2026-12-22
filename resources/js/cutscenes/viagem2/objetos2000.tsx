/**
 * Objetos de 2000 (pc-2000.svg, leds-modem-2000.svg, papel-de-parede-2000.svg redesenhados):
 * área de trabalho verde-azulada com janelas de bisel, modem externo, disquete de 3½ e CD.
 */
import type { ReactNode } from 'react';

interface Pos {
    x: number;
    y: number;
    escala?: number;
}
const tr = ({ x, y, escala = 1 }: Pos) => `translate(${x} ${y})${escala !== 1 ? ` scale(${escala})` : ''}`;

/** Janela com bisel de 2 px e barra de título vinho (#7A2E5D). */
export function JanelaBisel({ x, y, w, h, titulo, children, ativa = true }: { x: number; y: number; w: number; h: number; titulo: string; children?: ReactNode; ativa?: boolean }) {
    return (
        <g>
            <rect x={x} y={y} width={w} height={h} fill="#D2D2CB" />
            <path d={`M${x} ${y + h}V${y}H${x + w}`} fill="none" stroke="#FFFFFF" strokeWidth="2" />
            <path d={`M${x} ${y + h}H${x + w}V${y}`} fill="none" stroke="#77776F" strokeWidth="2" />
            <rect x={x + 3} y={y + 3} width={w - 6} height="18" fill={ativa ? '#7A2E5D' : '#8A8A82'} />
            <text x={x + 9} y={y + 16} fontFamily="Verdana, Arial, sans-serif" fontSize="12" fontWeight="700" fill="#FFFFFF">
                {titulo}
            </text>
            <rect x={x + w - 19} y={y + 6} width="13" height="12" fill="#D2D2CB" />
            <path d={`M${x + w - 16} ${y + 9}l7 6m0 -6l-7 6`} stroke="#101218" strokeWidth="1.6" />
            {children}
        </g>
    );
}

/** Área de trabalho de 2000 dentro de uma tela (coordenadas absolutas). */
export function Desktop({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children?: ReactNode }) {
    const clip = `hp-desk-${x}-${y}`;
    return (
        <g aria-hidden="true">
            <clipPath id={clip}>
                <rect x={x} y={y} width={w} height={h} />
            </clipPath>
            <g clipPath={`url(#${clip})`}>
                <rect x={x} y={y} width={w} height={h} fill="#2C7A7B" />
                {[0, 1, 2].map((i) => (
                    <g key={i}>
                        <rect x={x + 10} y={y + 10 + i * 44} width="22" height="20" fill="#F2F0E8" />
                        <rect x={x + 8} y={y + 33 + i * 44} width="26" height="4" fill="#D2D2CB" />
                    </g>
                ))}
                {children}
                <rect x={x} y={y + h - 18} width={w} height="18" fill="#D2D2CB" />
                <rect x={x} y={y + h - 18} width={w} height="2" fill="#FFFFFF" />
                <rect x={x + 3} y={y + h - 15} width="44" height="13" fill="#D2D2CB" stroke="#77776F" />
                <text x={x + 8} y={y + h - 5} fontFamily="Verdana, Arial, sans-serif" fontSize="9" fontWeight="700" fill="#101218">
                    Iniciar
                </text>
                <text x={x + w - 36} y={y + h - 5} fontFamily="Verdana, Arial, sans-serif" fontSize="9" fill="#101218">
                    00:12
                </text>
            </g>
            <g opacity="0.1">
                {Array.from({ length: Math.ceil(h / 4) }, (_, i) => (
                    <rect key={i} x={x} y={y + i * 4} width={w} height="1.2" fill="#000" />
                ))}
            </g>
        </g>
    );
}

/** Modem externo com a fileira de LEDs. `ativo` liga as luzes de transmissão. */
export function Modem({ ativo, conectado, ...p }: Pos & { ativo: boolean; conectado: boolean }) {
    const leds = ['HS', 'AA', 'CD', 'OH', 'RD', 'SD', 'TR', 'MR'];
    return (
        <g transform={tr(p)}>
            <path d="M0 40L14 0H186L200 40z" fill="#DDDDD6" />
            <rect x="0" y="40" width="200" height="22" rx="3" fill="#BFBFB7" />
            {leds.map((l, i) => {
                const acesa = l === 'MR' || l === 'TR' || (conectado && (l === 'CD' || l === 'HS' || l === 'OH')) || (ativo && (l === 'RD' || l === 'SD' || l === 'OH'));
                const pisca = ativo && (l === 'RD' || l === 'SD');
                return (
                    <g key={l}>
                        <rect
                            className={pisca ? 'hp-led' : undefined}
                            style={{ ['--hp-dur' as string]: `${0.25 + i * 0.07}s`, ['--hp-atraso' as string]: `${-i * 0.13}s` }}
                            x={16 + i * 22}
                            y="47"
                            width="9"
                            height="6"
                            fill={acesa ? (l === 'RD' || l === 'SD' ? '#FF6B57' : '#5CFF8F') : '#77776F'}
                        />
                        <text x={20 + i * 22} y="60" textAnchor="middle" fontFamily="Verdana, Arial, sans-serif" fontSize="5" fill="#26282B">
                            {l}
                        </text>
                    </g>
                );
            })}
            <text x="100" y="28" textAnchor="middle" fontFamily="Verdana, Arial, sans-serif" fontSize="11" fontWeight="700" fill="#77776F">
                56K
            </text>
        </g>
    );
}

/** Telefone fixo de teclas. */
export function Telefone(p: Pos) {
    return (
        <g transform={tr(p)}>
            <path d="M0 70L16 20H124L140 70z" fill="#E8E3D3" />
            <rect x="8" y="0" width="124" height="26" rx="13" fill="#D9D2BC" />
            {[0, 1, 2].map((r) =>
                [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={46 + c * 18} y={34 + r * 10} width="12" height="7" rx="1" fill="#A3A39B" />),
            )}
        </g>
    );
}

/** Disquete de 3½ (anos 90). */
export function Disquete35({ etiqueta, ...p }: Pos & { etiqueta: string }) {
    return (
        <g transform={tr(p)}>
            <path d="M-90 -90H80L90 -80V90H-90z" fill="#26282B" />
            <rect x="-40" y="-90" width="90" height="56" fill="#A3A39B" />
            <rect x="12" y="-82" width="22" height="40" fill="#26282B" />
            <rect x="-70" y="-10" width="140" height="96" fill="#F2F0E8" />
            <text x="-60" y="20" fontFamily="'IBM Plex Mono', monospace" fontSize="14" fontWeight="700" fill="#2F4A7D">
                {etiqueta}
            </text>
            <rect x="-60" y="34" width="110" height="2" fill="#A9BEDD" />
            <rect x="-60" y="52" width="110" height="2" fill="#A9BEDD" />
        </g>
    );
}

/** CD gravado, com a etiqueta escrita de caneta. `giro` em graus. */
export function CD({ etiqueta, giro = 0, ...p }: Pos & { etiqueta: string; giro?: number }) {
    return (
        <g transform={tr(p)}>
            <circle r="100" fill="#C4C8DC" />
            <g transform={`rotate(${giro})`}>
                {/* reflexo em setores chapados, sem gradiente */}
                <path d="M0 0L100 0A100 100 0 0 1 70 71z" fill="#8AA6FF" opacity="0.5" />
                <path d="M0 0L-100 0A100 100 0 0 1 -70 -71z" fill="#FFD84A" opacity="0.35" />
                <path d="M0 0L-30 95A100 100 0 0 1 -71 70z" fill="#B79CFF" opacity="0.4" />
                <text x="0" y="-52" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="15" fontWeight="700" fill="#22334F">
                    {etiqueta}
                </text>
            </g>
            <circle r="34" fill="#E6E6DF" />
            <circle r="14" fill="#101218" />
        </g>
    );
}

/** Pizza em caixas empilhadas. */
export function CaixasDePizza(p: Pos) {
    return (
        <g transform={tr(p)}>
            {[0, 1, 2].map((i) => (
                <g key={i} transform={`translate(${(i % 2) * 8 - 4} ${-i * 22}) rotate(${(i - 1) * 2})`}>
                    <rect width="170" height="22" fill="#D8B27C" />
                    <rect y="0" width="170" height="5" fill="#C08F56" />
                    <circle cx="85" cy="12" r="7" fill="#D9533B" />
                </g>
            ))}
            <g transform="translate(60 -44) rotate(-4)">
                <path d="M0 0L60 0L30 -46z" fill="#FFD98A" />
                <circle cx="24" cy="-12" r="5" fill="#D9533B" />
                <circle cx="38" cy="-6" r="4" fill="#D9533B" />
            </g>
        </g>
    );
}
