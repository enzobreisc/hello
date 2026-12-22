const MONO = '"IBM Plex Mono", ui-monospace, monospace';
const COURIER = '"Courier New", monospace';
const TAHOMA = 'Tahoma, Verdana, Arial, sans-serif';

/** O presente da Dona Marlene: um boleto quitado, emoldurado, "pago uma só vez". */
export function BoletoEmoldurado() {
    return (
        <svg width={560} height={400} viewBox="0 0 560 400" role="img" aria-label="Boleto quitado numa moldura dourada, com a frase pago uma só vez">
            <rect x={10} y={10} width={540} height={380} fill="#B98A3E" />
            <rect x={26} y={26} width={508} height={348} fill="#8C6238" />
            <rect x={42} y={42} width={476} height={316} fill="#F7F4EA" />
            <g fontFamily={TAHOMA} fill="#22334F">
                <text x={62} y={78} fontSize={16} fontWeight={700}>
                    LOJA DA MARLENE · BOLETO 4471
                </text>
                <rect x={62} y={90} width={436} height={2} fill="#22334F" />
                <text x={62} y={124} fontSize={14}>
                    Vencimento: 10/06/2005
                </text>
                <text x={62} y={150} fontSize={14}>
                    Valor: R$ 129,90 · kit jantar a dois
                </text>
            </g>
            {Array.from({ length: 44 }, (_, i) => (
                <rect key={i} x={62 + i * 10} y={180} width={i % 3 ? 4 : 7} height={54} fill="#101218" />
            ))}
            <g transform="rotate(-12 280 300)">
                <rect x={150} y={262} width={260} height={70} fill="none" stroke="#C9332B" strokeWidth={6} rx={6} />
                <text x={280} y={292} textAnchor="middle" fontFamily={COURIER} fontWeight={700} fontSize={26} fill="#C9332B">
                    PAGO
                </text>
                <text x={280} y={320} textAnchor="middle" fontFamily={COURIER} fontWeight={700} fontSize={20} fill="#C9332B">
                    uma só vez
                </text>
            </g>
        </svg>
    );
}

/** Pacote de bolacha para a viagem. */
export function Bolacha() {
    return (
        <svg width={420} height={300} viewBox="0 0 420 300" role="img" aria-label="Pacote de bolacha de maisena, para a viagem">
            <path d="M40 90Q30 150 40 210L380 210Q390 150 380 90z" fill="#E8C24A" />
            <path d="M40 90l-16 -14 16 -8 14 8zM40 210l-16 14 16 8 14 -8zM380 90l16 -14 -16 -8 -14 8zM380 210l16 14 -16 8 -14 -8z" fill="#D6AE38" />
            <rect x={110} y={112} width={200} height={76} rx={38} fill="#C9332B" />
            <text x={210} y={160} textAnchor="middle" fontFamily={TAHOMA} fontWeight={700} fontSize={30} fill="#FFFFFF">
                MAISENA
            </text>
            {[0, 1, 2].map((i) => (
                <circle key={i} cx={330 + i * 4} cy={150} r={34} fill="#F2D9A0" stroke="#D9B878" strokeWidth={3} opacity={i === 2 ? 1 : 0} />
            ))}
        </svg>
    );
}

/** A ficha colada no gabinete: "pulou 2015". */
export function Ficha() {
    return (
        <svg width={460} height={300} viewBox="0 0 460 300" role="img" aria-label="Ficha colada no gabinete do Hello: pulou 2015">
            <rect x={20} y={20} width={420} height={260} rx={10} fill="#F2F0E8" transform="rotate(-3 230 150)" />
            <g transform="rotate(-3 230 150)" fontFamily={MONO}>
                <text x={52} y={74} fontSize={22} fontWeight={700} fill="#101218">
                    hello · ficha
                </text>
                <rect x={52} y={88} width={356} height={2} fill="#101218" />
                <text x={52} y={130} fontSize={20} fill="#3A3D45">
                    1985  asm    ok
                </text>
                <text x={52} y={164} fontSize={20} fill="#3A3D45">
                    2005  sql    ok
                </text>
                <text x={52} y={198} fontSize={20} fill="#C9332B" fontWeight={700}>
                    2015  pulou
                </text>
                <text x={52} y={232} fontSize={20} fill="#3A3D45">
                    2026  md     ...
                </text>
            </g>
        </svg>
    );
}
