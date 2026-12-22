/** Close da viagem 4: a panela de pressão da venda em dobro, com o nome gravado na tampa (s09). */
export function Panela() {
    return (
        <svg width={440} height={400} viewBox="0 0 440 400" role="img" aria-label="Panela de pressão com o nome gravado na tampa">
            <rect x={20} y={176} width={70} height={22} rx={11} fill="#23272F" />
            <rect x={350} y={176} width={70} height={22} rx={11} fill="#23272F" />
            <path d="M80 190h280v150q0 40 -40 40H120q-40 0 -40 -40z" fill="#B9BECA" />
            <path d="M80 220h280v14H80z" fill="#9AA3AE" />
            <ellipse cx={220} cy={190} rx={150} ry={44} fill="#D7DAE0" />
            <ellipse cx={220} cy={186} rx={132} ry={36} fill="#C8CCD3" />
            <rect x={60} y={150} width={320} height={22} rx={11} fill="#23272F" transform="rotate(-4 220 161)" />
            <rect x={206} y={118} width={28} height={40} rx={6} fill="#5B606B" />
            <circle cx={220} cy={112} r={12} fill="#23272F" />
            <text x={220} y={202} textAnchor="middle" fontFamily='"Courier New", monospace' fontWeight={700} fontSize={22} fill="#5B606B">
                Para você, de Marlene
            </text>
            <text x={220} y={226} textAnchor="middle" fontFamily='"Courier New", monospace' fontSize={15} fill="#6B6F78">
                vendida 2 vezes · 24/12/2005
            </text>
            <path d="M120 300q100 30 200 0" fill="none" stroke="#FFFFFF" strokeWidth={6} opacity={0.4} />
            <path d="M216 96q-10 -20 4 -40M232 96q14 -18 2 -44" fill="none" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" className="pp-vapor" />
        </svg>
    );
}
