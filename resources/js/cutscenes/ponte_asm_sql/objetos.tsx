const MONO = '"IBM Plex Mono", ui-monospace, monospace';

/** A folha do caderno da Dalva: "existe" de um lado, "versão 2, anotada" do outro. */
export function FolhaDupla() {
    const pauta = (x: number) =>
        Array.from({ length: 12 }, (_, i) => <rect key={`${x}-${i}`} x={x + 16} y={70 + i * 26} width={248} height={1.5} fill="#A9BEDD" />);
    return (
        <svg width={620} height={420} viewBox="0 0 620 420" role="img" aria-label="Folha do caderno da professora: existe de um lado, versão 2, anotada do outro">
            {/* frente */}
            <g transform="rotate(-5 160 210)">
                <rect x={20} y={30} width={280} height={360} rx={4} fill="#FBF7EA" />
                {pauta(20)}
                <rect x={64} y={30} width={2.5} height={360} fill="#E08A7A" />
                <text x={170} y={226} textAnchor="middle" fontFamily={MONO} fontSize={58} fontWeight={700} fill="#2F4A7D" transform="rotate(-4 170 210)">
                    existe
                </text>
                <text x={274} y={370} textAnchor="end" fontFamily={MONO} fontSize={15} fill="#2F4A7D">
                    D.Q. 12/85
                </text>
            </g>
            {/* verso, que aparece por transparência e dobrado ao lado */}
            <g transform="rotate(4 460 210)">
                <rect x={320} y={30} width={280} height={360} rx={4} fill="#F3EEDC" />
                {pauta(320)}
                <rect x={556} y={30} width={2.5} height={360} fill="#E08A7A" />
                <text x={452} y={196} textAnchor="middle" fontFamily={MONO} fontSize={38} fontWeight={700} fill="#2F4A7D">
                    versão 2,
                </text>
                <text x={452} y={244} textAnchor="middle" fontFamily={MONO} fontSize={38} fontWeight={700} fill="#2F4A7D">
                    anotada
                </text>
                <text x={452} y={300} textAnchor="middle" fontFamily={MONO} fontSize={16} fill="#5B606B">
                    (obras: 1989, 2000)
                </text>
            </g>
        </svg>
    );
}

/** Torpedo de maio de 2005, no celular de teclinha. */
export function TorpedoNamorados() {
    return (
        <svg width={300} height={470} viewBox="0 0 300 470" role="img" aria-label="Torpedo da Dona Marlene: sistema parado, cliente ligando, Dia dos Namorados quinta, venha">
            <rect x={20} y={10} width={260} height={450} rx={48} fill="#3A3D45" />
            <rect x={34} y={24} width={232} height={422} rx={40} fill="#4A4E57" />
            <rect x={120} y={40} width={60} height={8} rx={4} fill="#26282B" />
            <rect x={50} y={66} width={200} height={190} fill="#A9C28F" stroke="#26282B" strokeWidth={4} />
            <g fontFamily="VT323, monospace" fill="#22301A">
                <text x={60} y={90} fontSize={20}>
                    Torpedo: MARLENE
                </text>
                <rect x={58} y={98} width={184} height={2} fill="#22301A" />
                <text x={60} y={126} fontSize={22}>
                    SISTEMA PARADO.
                </text>
                <text x={60} y={150} fontSize={22}>
                    CLIENTE LIGANDO.
                </text>
                <text x={60} y={174} fontSize={22}>
                    DIA DOS NAMORADOS
                </text>
                <text x={60} y={198} fontSize={22}>
                    QUINTA. VENHA.
                </text>
                <text x={60} y={244} fontSize={18}>
                    Responder   Sair
                </text>
            </g>
            {Array.from({ length: 12 }).map((_, i) => (
                <rect key={i} x={66 + (i % 3) * 60} y={286 + Math.floor(i / 3) * 40} width={48} height={28} rx={10} fill="#9AA0B0" />
            ))}
        </svg>
    );
}
