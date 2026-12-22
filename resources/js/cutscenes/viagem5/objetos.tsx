/** Close da viagem 5: o adesivo que a Bia entrega, ainda com a película (s10). */
export function Adesivo() {
    return (
        <svg width={480} height={300} viewBox="0 0 480 300" role="img" aria-label="Adesivo retangular, letra branca em fundo preto: Isso é um PR pequeno">
            <rect x={30} y={40} width={420} height={220} rx={18} fill="#F2F0E8" />
            <rect x={48} y={58} width={384} height={184} rx={12} fill="#101218" />
            <text x={240} y={140} textAnchor="middle" fontFamily='"Space Grotesk", system-ui, sans-serif' fontWeight={700} fontSize={40} fill="#FFFFFF">
                Isso é um
            </text>
            <text x={240} y={192} textAnchor="middle" fontFamily='"Space Grotesk", system-ui, sans-serif' fontWeight={700} fontSize={40} fill="#FFFFFF">
                PR pequeno
            </text>
            <path d="M380 40h70v70z" fill="#D5D2E2" />
            <path d="M380 40l70 70H380z" fill="#FFFFFF" opacity={0.8} />
        </svg>
    );
}
