import devBruto from '../../../../design/svg/dev-2000.svg?raw';
import ledsBruto from '../../../../design/svg/leds-modem-2000.svg?raw';
import quartoBruto from '../../../../design/svg/quarto-2000.svg?raw';
import telaBruto from '../../../../design/svg/tela-2000.svg?raw';
import type { Alvos } from '../final/comum/Estagio';
import { Camada, interiorDoSvg, prepararQuarto } from '../final/comum/svg';

const QUARTO = prepararQuarto(quartoBruto);
const DEV = interiorDoSvg(devBruto);
const TELA = interiorDoSvg(telaBruto);
const LEDS = interiorDoSvg(ledsBruto);

/**
 * Agência de sites no recesso de fim de ano de 2000, de noite: pizza fria, CRT,
 * ventilador do servidor e uma lâmpada incandescente que pisca. Base: quarto-2000.svg.
 */
export default function Agencia2000({
    alvo,
    helloFala,
    luzApagada,
    fusao,
}: {
    alvo?: Alvos['alvo'];
    helloFala: boolean;
    luzApagada: boolean;
    fusao: boolean;
}) {
    return (
        <g>
            <Camada svg={QUARTO} />

            {/* janela: estrelas piscando, e na fusão a casa velha vira prédio comercial */}
            <g aria-hidden="true">
                {[
                    [82, 140],
                    [120, 132],
                    [204, 150],
                    [226, 196],
                    [150, 176],
                ].map(([x, y], i) => (
                    <circle key={i} cx={x} cy={y} r={1.8} fill="#FFF6D8" className="pp-respira" style={{ animationDelay: `${i * 0.7}s` }} />
                ))}
                <rect x={174} y={250} width={8} height={7} fill="#FFE3A0" className="pp-pisca" style={{ animationDuration: '6s' }} />
                <g style={{ opacity: fusao ? 1 : 0, transition: 'opacity 2.4s ease' }}>
                    <rect x={68} y={190} width={172} height={144} fill="#2B3352" />
                    <rect x={82} y={160} width={92} height={174} fill="#3A4570" />
                    {Array.from({ length: 6 }).map((_, l) =>
                        Array.from({ length: 4 }).map((__, c) => (
                            <rect key={`${l}-${c}`} x={90 + c * 20} y={172 + l * 26} width={12} height={12} fill={(l + c) % 3 ? '#FFE3A0' : '#55608A'} />
                        )),
                    )}
                    <rect x={184} y={214} width={56} height={120} fill="#323B60" />
                    <rect x={82} y={150} width={92} height={10} fill="#FF9A5C" />
                </g>
            </g>

            {/* calendário da agência */}
            <g aria-hidden="true">
                <rect x={284} y={112} width={120} height={150} fill="#F2F0E8" />
                <rect x={284} y={112} width={120} height={30} fill="#7A2E5D" />
                <text x={344} y={133} textAnchor="middle" fontFamily="Verdana, Arial, sans-serif" fontSize={13} fontWeight={700} fill="#FFFFFF">
                    DEZ 2000
                </text>
                {Array.from({ length: 35 }).map((_, i) => (
                    <rect key={i} x={292 + (i % 7) * 15.5} y={152 + Math.floor(i / 7) * 20} width={11} height={13} fill={i === 32 ? '#FFB23E' : '#D2D2CB'} />
                ))}
                <path d="M383 205l14 18" stroke="#8C1D1D" strokeWidth={3} />
                <path d="M397 205l-14 18" stroke="#8C1D1D" strokeWidth={3} />
            </g>

            <defs>
                <radialGradient id="ag-luz">
                    <stop offset="0" stopColor="#FFD08A" stopOpacity={0.55} />
                    <stop offset="0.45" stopColor="#FFB060" stopOpacity={0.2} />
                    <stop offset="1" stopColor="#FFD08A" stopOpacity={0} />
                </radialGradient>
                <radialGradient id="ag-crt">
                    <stop offset="0" stopColor="#6EA0FF" stopOpacity={0.55} />
                    <stop offset="1" stopColor="#6EA0FF" stopOpacity={0} />
                </radialGradient>
            </defs>

            {/* ventilador do servidor no gabinete */}
            <g aria-hidden="true">
                <circle cx={294} cy={500} r={26} fill="#A3A39B" />
                <circle cx={294} cy={500} r={22} fill="#3A3A36" />
                <g className="pp-gira" style={{ animationDuration: '0.5s' }}>
                    {[0, 72, 144, 216, 288].map((a) => (
                        <path key={a} d="M294 500l4 -19q6 8 -4 19z" fill="#8A8A82" transform={`rotate(${a} 294 500)`} />
                    ))}
                </g>
                <circle cx={294} cy={500} r={5} fill="#DDDDD6" />
                <path d="M270 500h48M294 476v48" stroke="#DDDDD6" strokeWidth={1.5} opacity={0.6} />
            </g>

            {/* LEDs do modem piscando */}
            <g aria-hidden="true">
                <Camada svg={LEDS} />
                <rect x={1090} y={586} width={9} height={6} fill="#1E5C3A" className="pp-pisca" style={{ animationDuration: '0.34s' }} />
                <rect x={1108} y={586} width={9} height={6} fill="#1E5C3A" className="pp-pisca" style={{ animationDuration: '0.52s', animationDelay: '0.1s' }} />
            </g>

            {/* caixa de pizza fria */}
            <g aria-hidden="true">
                <path d="M54 680L88 628H268L246 680z" fill="#B8935F" />
                <path d="M70 672L96 636H256L238 672z" fill="#C9A26B" />
                <text x={176} y={662} textAnchor="middle" fontFamily="Verdana, Arial, sans-serif" fontWeight={700} fontSize={14} fill="#8C1D1D">
                    PIZZA
                </text>
                <rect x={54} y={680} width={192} height={86} fill="#D8B888" />
                <path d="M150 690L222 704 196 758z" fill="#E8B04A" />
                <path d="M150 690L222 704 196 758z" fill="none" stroke="#C9822E" strokeWidth={5} />
                <circle cx={194} cy={716} r={6} fill="#B8462E" />
                <circle cx={200} cy={738} r={5} fill="#B8462E" />
                <path d="M142 696L84 716 110 758z" fill="#E8B04A" />
                <path d="M142 696L84 716 110 758z" fill="none" stroke="#C9822E" strokeWidth={5} />
                <circle cx={106} cy={730} r={6} fill="#B8462E" />
            </g>

            {/* noite: a agência escurece; a lâmpada e o CRT são as únicas luzes */}
            <rect width={1280} height={800} fill="#0A0E24" style={{ opacity: luzApagada ? 0.78 : 0.5, transition: 'opacity 0.35s', mixBlendMode: 'multiply' }} pointerEvents="none" />
            {/* lâmpada incandescente pendurada */}
            <g aria-hidden="true">
                <path d="M700 0V64" stroke="#26282B" strokeWidth={3} />
                <rect x={692} y={58} width={16} height={12} fill="#7A7A72" />
                <circle cx={700} cy={82} r={14} fill={luzApagada ? '#8A877A' : '#FFE8A8'} style={{ transition: 'fill 0.3s' }} />
                <g className={luzApagada ? undefined : 'pp-lampada'} style={{ opacity: luzApagada ? 0 : 1, transition: 'opacity 0.25s' }}>
                    <circle cx={700} cy={82} r={30} fill="#FFE8A8" opacity={0.35} />
                    <circle cx={700} cy={82} r={520} fill="url(#ag-luz)" style={{ mixBlendMode: 'screen' }} />
                </g>
            </g>
            {/* CRT ligado com a tela da fase e o brilho que aumenta quando o Hello fala */}
            <g ref={alvo?.('tela')}>
                <rect x={430} y={200} width={420} height={320} fill="url(#ag-crt)" style={{ opacity: helloFala ? 1 : 0.6, transition: 'opacity 0.5s', mixBlendMode: 'screen' }} />
                <Camada svg={TELA} />
                <rect x={480} y={235} width={320} height={250} fill="#FFFFFF" style={{ opacity: helloFala ? 0.08 : 0, transition: 'opacity 0.4s' }} />
                <g opacity={0.12}>
                    {Array.from({ length: 25 }).map((_, i) => (
                        <rect key={i} x={480} y={236 + i * 10} width={320} height={2} fill="#101218" />
                    ))}
                </g>
                {helloFala && (
                    <g>
                        <rect x={668} y={448} width={120} height={28} fill="#7A2E5D" />
                        <text x={678} y={467} fontFamily="Verdana, Arial, sans-serif" fontSize={13} fill="#FFFFFF">
                            hello diz...
                        </text>
                        <rect x={770} y={456} width={8} height={12} fill="#FFFFFF" className="pp-pisca" />
                    </g>
                )}
            </g>

            {/* dev de costas, na cadeira giratória */}
            <g ref={alvo?.('cadeira')} style={{ filter: luzApagada ? 'brightness(0.35)' : 'brightness(0.62)', transition: 'filter 0.35s' }}>
                <g className="pp-digita">
                    <Camada svg={DEV} />
                </g>
            </g>

        </g>
    );
}
