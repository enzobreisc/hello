/** Close do Final: o crachá de revisor do time, entregue pela Tânia (s11). */
export function Cracha() {
    return (
        <svg width={340} height={460} viewBox="0 0 340 460" role="img" aria-label="Crachá de revisor do time, com cordão roxo e o nome do jogador">
            <path d="M120 0l40 80M220 0l-40 80" stroke="#B79CFF" strokeWidth={14} />
            <rect x={150} y={70} width={40} height={30} rx={6} fill="#9AA0B0" />
            <rect x={40} y={96} width={260} height={350} rx={18} fill="#F2F0E8" />
            <rect x={40} y={96} width={260} height={74} rx={18} fill="#2B2740" />
            <rect x={40} y={150} width={260} height={20} fill="#2B2740" />
            <text x={170} y={142} textAnchor="middle" fontFamily='"IBM Plex Mono", ui-monospace, monospace' fontWeight={600} fontSize={24} fill="#F2F0E8">
                hello<tspan fill="#B79CFF">.md</tspan>
            </text>
            <circle cx={170} cy={240} r={46} fill="#D5D2E2" />
            <text x={170} y={258} textAnchor="middle" fontFamily='"IBM Plex Mono", ui-monospace, monospace' fontWeight={600} fontSize={46} fill="#2B2740">
                A&gt;_
            </text>
            <text x={170} y={326} textAnchor="middle" fontFamily='"Space Grotesk", system-ui, sans-serif' fontWeight={700} fontSize={30} fill="#101218">
                você
            </text>
            <rect x={78} y={348} width={184} height={40} rx={20} fill="#1D3B2C" />
            <text x={170} y={375} textAnchor="middle" fontFamily='"Space Grotesk", system-ui, sans-serif' fontWeight={700} fontSize={19} fill="#5CD68A">
                Revisor do time
            </text>
            <text x={170} y={424} textAnchor="middle" fontFamily='"IBM Plex Mono", ui-monospace, monospace' fontSize={15} fill="#59606E">
                dez · 2026 · aprova PR pequeno
            </text>
        </svg>
    );
}
