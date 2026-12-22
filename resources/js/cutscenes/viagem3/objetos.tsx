/** Closes de objeto da viagem 3 (efeito {tipo: 'objeto'} dos nós s10, c02 e c14). */

const TAHOMA = 'Tahoma, Verdana, Arial, sans-serif';

export function Cracha2000() {
    return (
        <svg width={360} height={420} viewBox="0 0 360 420" role="img" aria-label="Crachá de plástico com o nome digitado errado">
            <rect x={150} y={0} width={60} height={70} fill="#4F74E8" />
            <rect x={164} y={50} width={32} height={34} fill="#B9BCC8" rx={4} />
            <rect x={30} y={70} width={300} height={340} fill="#E8EEF5" rx={16} stroke="#B9C6D6" strokeWidth={4} />
            <rect x={156} y={86} width={48} height={10} fill="#B9C6D6" rx={5} />
            <rect x={44} y={110} width={272} height={50} fill="#7A2E5D" />
            <text x={180} y={143} textAnchor="middle" fontFamily="Verdana, Arial, sans-serif" fontWeight={700} fontSize={18} fill="#FFFFFF">
                AGÊNCIA PONTO-COM
            </text>
            <rect x={60} y={180} width={96} height={116} fill="#8FB3BF" />
            <circle cx={108} cy={226} r={24} fill="#2A1E16" />
            <path d="M68 296q40 -52 80 0z" fill="#3D5A80" />
            <text x={172} y={208} fontFamily="Verdana, Arial, sans-serif" fontSize={14} fill="#5A6070">
                NOME
            </text>
            <text x={172} y={236} fontFamily='"Courier New", monospace' fontSize={21} fontWeight={700} fill="#101218">
                Voc&amp;ecirc;
            </text>
            <text x={172} y={268} fontFamily="Verdana, Arial, sans-serif" fontSize={14} fill="#5A6070">
                CARGO
            </text>
            <text x={172} y={292} fontFamily="Verdana, Arial, sans-serif" fontSize={17} fill="#101218">
                Webmaster
            </text>
            <text x={180} y={350} textAnchor="middle" fontFamily='"Courier New", monospace' fontSize={15} fill="#8C1D1D">
                confira a entrada do usuário
            </text>
            <text x={180} y={384} textAnchor="middle" fontFamily="Verdana, Arial, sans-serif" fontSize={13} fill="#5A6070">
                recesso · dezembro de 2000
            </text>
        </svg>
    );
}

export function TelaDoCelular() {
    return (
        <svg width={300} height={470} viewBox="0 0 300 470" role="img" aria-label="Tela monocromática do celular com o torpedo da Dona Marlene">
            <rect x={20} y={10} width={260} height={450} rx={48} fill="#3A3D45" />
            <rect x={34} y={24} width={232} height={422} rx={40} fill="#4A4E57" />
            <rect x={120} y={40} width={60} height={8} rx={4} fill="#26282B" />
            <rect x={50} y={66} width={200} height={190} fill="#A9C28F" stroke="#26282B" strokeWidth={4} />
            <g fontFamily="VT323, monospace" fill="#22301A">
                <text x={60} y={92} fontSize={22}>
                    Torpedo: MARLENE
                </text>
                <rect x={58} y={100} width={184} height={2} fill="#22301A" />
                <text x={60} y={134} fontSize={26}>
                    SISTEMA PARADO.
                </text>
                <text x={60} y={164} fontSize={26}>
                    CLIENTE LIGANDO.
                </text>
                <text x={60} y={194} fontSize={26}>
                    VENHA.
                </text>
                <text x={60} y={244} fontSize={20}>
                    Responder   Sair
                </text>
            </g>
            {Array.from({ length: 12 }).map((_, i) => (
                <rect key={i} x={66 + (i % 3) * 60} y={286 + Math.floor(i / 3) * 40} width={48} height={28} rx={10} fill="#9AA0B0" />
            ))}
        </svg>
    );
}

export function Xerox() {
    return (
        <svg width={420} height={480} viewBox="0 0 420 480" role="img" aria-label="Xerox grampeada do artigo de Codd, de 1970">
            <rect x={44} y={34} width={340} height={430} fill="#D9D6CC" transform="rotate(4 214 249)" />
            <rect x={30} y={22} width={340} height={430} fill="#ECEAE2" transform="rotate(-2 200 237)" />
            <g transform="rotate(-2 200 237)">
                <rect x={30} y={22} width={340} height={430} fill="url(#xx-grao)" opacity={0.5} />
                <path d="M46 38l22 -6" stroke="#7E8794" strokeWidth={5} strokeLinecap="round" />
                <text x={200} y={74} textAnchor="middle" fontFamily='"Times New Roman", serif' fontSize={13} fill="#3A3A36">
                    Communications of the ACM · 1970
                </text>
                <text x={200} y={118} textAnchor="middle" fontFamily='"Times New Roman", serif' fontWeight={700} fontSize={22} fill="#101218">
                    A Relational Model of Data
                </text>
                <text x={200} y={146} textAnchor="middle" fontFamily='"Times New Roman", serif' fontWeight={700} fontSize={22} fill="#101218">
                    for Large Shared Data Banks
                </text>
                <text x={200} y={178} textAnchor="middle" fontFamily='"Times New Roman", serif' fontSize={16} fill="#3A3A36">
                    E. F. Codd
                </text>
                {Array.from({ length: 12 }).map((_, i) => (
                    <rect key={i} x={i % 2 ? 214 : 56} y={206 + Math.floor(i / 2) * 34} width={i % 3 === 2 ? 110 : 130} height={7} fill="#9A9890" />
                ))}
                {Array.from({ length: 12 }).map((_, i) => (
                    <rect key={`b${i}`} x={i % 2 ? 214 : 56} y={220 + Math.floor(i / 2) * 34} width={124} height={7} fill="#B4B2AA" />
                ))}
                <path d="M300 420q20 -30 50 -10" stroke="#2D6CA2" strokeWidth={3} fill="none" />
                <text x={290} y={440} fontFamily={TAHOMA} fontSize={13} fill="#2D6CA2">
                    lê isso!! — G.
                </text>
            </g>
            <defs>
                <pattern id="xx-grao" width="6" height="6" patternUnits="userSpaceOnUse">
                    <rect width="1" height="1" fill="#6B6F78" />
                </pattern>
            </defs>
        </svg>
    );
}
