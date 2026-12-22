import devBruto from '../../../../design/svg/dev-2015.svg?raw';
import quartoBruto from '../../../../design/svg/quarto-2015.svg?raw';
import telaBruto from '../../../../design/svg/tela-2015.svg?raw';
import './cenas.css';
import type { Alvos } from '../final/comum/Estagio';
import { Camada, interiorDoSvg, prepararQuarto } from '../final/comum/svg';

const QUARTO = prepararQuarto(quartoBruto);
const DEV = interiorDoSvg(devBruto);
const TELA = interiorDoSvg(telaBruto);
const MONO = '"IBM Plex Mono", ui-monospace, monospace';
const GROTESK = '"Space Grotesk", system-ui, sans-serif';

export type TelaDoCoworking = 'abas' | 'debounce' | 'contador' | 'pronto';
export type QuadroDoCoworking = 'riscado' | 'explicado' | 'resolvido';

/**
 * Coworking de tijolo aparente em 2015: mesa comprida, notebook com adesivos,
 * máquina de café, quadro branco com DEBOUNCE? riscado e vinte abas no monitor.
 * Base: quarto-2015.svg. Serve à chegada da viagem 4 e à saída da viagem 5.
 */
export default function Coworking2015({
    alvo,
    helloFala,
    tela,
    quadro,
    fimDeTarde = false,
}: {
    alvo?: Alvos['alvo'];
    helloFala: boolean;
    tela: TelaDoCoworking;
    quadro: QuadroDoCoworking;
    fimDeTarde?: boolean;
}) {
    return (
        <g>
            <Camada svg={QUARTO} />
            <defs>
                <pattern id="cw-tijolo" width="64" height="28" patternUnits="userSpaceOnUse">
                    <rect width="64" height="28" fill="#E9E1D6" />
                    <rect x="2" y="2" width="60" height="11" fill="#C0694A" />
                    <rect x="-30" y="16" width="60" height="11" fill="#B55E42" />
                    <rect x="34" y="16" width="60" height="11" fill="#C47456" />
                </pattern>
                <mask id="cw-parede">
                    <rect width="1280" height="600" fill="#FFFFFF" />
                    <rect x="54" y="108" width="200" height="242" fill="#000000" />
                    <rect x="940" y="118" width="100" height="128" fill="#000000" />
                    <circle cx="1120" cy="190" r="66" fill="#000000" />
                    <rect x="364" y="194" width="552" height="340" fill="#000000" />
                </mask>
                <radialGradient id="cw-lampada">
                    <stop offset="0" stopColor="#FFD08A" stopOpacity={0.6} />
                    <stop offset="1" stopColor="#FFD08A" stopOpacity={0} />
                </radialGradient>
                <linearGradient id="cw-raio" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#FFC46B" stopOpacity={0.55} />
                    <stop offset="1" stopColor="#FFC46B" stopOpacity={0} />
                </linearGradient>
            </defs>

            {/* tijolo aparente: multiplicado sobre a parede, sem cobrir janela, pôster, relógio e monitor */}
            <rect width={1280} height={600} fill="url(#cw-tijolo)" mask="url(#cw-parede)" style={{ mixBlendMode: 'multiply' }} opacity={0.62} />

            {/* janela: céu do fim de tarde na saída da viagem 5 */}
            {fimDeTarde && <rect x={68} y={122} width={172} height={212} fill="#F2B36B" style={{ mixBlendMode: 'multiply' }} />}

            {/* quadro branco acima do monitor */}
            <g aria-hidden="true">
                <rect x={404} y={22} width={472} height={160} fill="#FAFAF7" stroke="#B9BECA" strokeWidth={6} rx={4} />
                <rect x={600} y={182} width={80} height={6} fill="#B9BECA" />
                <rect x={420} y={176} width={30} height={7} fill="#3D7BE0" rx={2} />
                <rect x={456} y={176} width={30} height={7} fill="#D83A3A" rx={2} />
                <g fontFamily={GROTESK} fontWeight={700}>
                    <text x={436} y={86} fontSize={44} fill="#3D7BE0">
                        DEBOUNCE?
                    </text>
                    {/* riscado três vezes */}
                    <path d="M428 60L700 88M430 78L704 56M432 70H706" stroke="#D83A3A" strokeWidth={5} strokeLinecap="round" />
                    {quadro === 'riscado' && (
                        <g>
                            <text x={730} y={62} fontSize={20} fill="#16191F">
                                busca: 1 req
                            </text>
                            <text x={730} y={88} fontSize={20} fill="#16191F">
                                por LETRA?!
                            </text>
                            {Array.from({ length: 9 }).map((_, i) => (
                                <path key={i} d={`M${440 + i * 26} 150v-22`} stroke="#16191F" strokeWidth={4} strokeLinecap="round" />
                            ))}
                            <text x={680} y={156} fontSize={18} fill="#D83A3A">
                                servidor chorando
                            </text>
                        </g>
                    )}
                    {quadro !== 'riscado' && (
                        <g>
                            {[0, 1, 2, 3].map((i) => (
                                <path key={i} d={`M${440 + i * 26} 150v-22`} stroke="#16191F" strokeWidth={4} strokeLinecap="round" />
                            ))}
                            <path d="M548 139H690" stroke="#16191F" strokeWidth={3} strokeDasharray="6 6" />
                            <text x={560} y={130} fontSize={16} fill="#16191F">
                                espera 300 ms
                            </text>
                            <path d="M702 150v-30" stroke="#3D7BE0" strokeWidth={6} strokeLinecap="round" />
                            <text x={716} y={150} fontSize={18} fill="#3D7BE0">
                                1 busca
                            </text>
                            <text x={730} y={70} fontSize={17} fill="#16191F">
                                closure + timer
                            </text>
                            {quadro === 'resolvido' && (
                                <text x={760} y={104} fontSize={26} fill="#1E5C3A">
                                    OK
                                </text>
                            )}
                        </g>
                    )}
                </g>
            </g>

            {/* luminárias penduradas */}
            {[300, 990].map((x) => (
                <g key={x} aria-hidden="true">
                    <path d={`M${x} 0V58`} stroke="#23272F" strokeWidth={2} />
                    <path d={`M${x - 16} 58h32l-6 14h-20z`} fill="#23272F" />
                    <circle cx={x} cy={80} r={9} fill="#FFE8A8" />
                    <circle cx={x} cy={80} r={150} fill="url(#cw-lampada)" style={{ mixBlendMode: 'screen' }} className="pp-respira" />
                </g>
            ))}

            {/* máquina de café com vapor */}
            <g aria-hidden="true">
                <rect x={256} y={470} width={96} height={130} fill="#2B2F38" rx={8} />
                <rect x={266} y={480} width={76} height={30} fill="#9AA3AE" rx={4} />
                <circle cx={326} cy={495} r={5} fill="#5CD68A" className="pp-respira" />
                <rect x={292} y={518} width={24} height={14} fill="#C8CCD3" />
                <rect x={286} y={560} width={36} height={32} fill="#F5F6F8" rx={3} />
                <path d="M298 552q-6 -10 0 -20M310 552q6 -12 0 -22" fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" className="pp-vapor" />
            </g>

            {/* notebook de alguém, com adesivos, do outro lado da mesa */}
            <g aria-hidden="true">
                <rect x={1080} y={472} width={176} height={128} fill="#B9BECA" rx={8} />
                <rect x={1096} y={488} width={40} height={40} fill="#FFD84A" rx={4} />
                <text x={1116} y={517} textAnchor="middle" fontFamily={MONO} fontWeight={600} fontSize={18} fill="#16191F">
                    JS
                </text>
                <rect x={1150} y={496} width={84} height={24} fill="#16191F" rx={12} transform="rotate(-8 1192 508)" />
                <text x={1192} y={513} textAnchor="middle" fontFamily={MONO} fontSize={13} fill="#FFFFFF" transform="rotate(-8 1192 508)">
                    {'{ hello }'}
                </text>
                <circle cx={1130} cy={566} r={18} fill="#F28E8E" />
                <text x={1130} y={572} textAnchor="middle" fontFamily={GROTESK} fontWeight={700} fontSize={14} fill="#16191F">
                    PR
                </text>
                <rect x={1172} y={548} width={60} height={30} fill="#B79CFF" rx={6} transform="rotate(6 1202 563)" />
            </g>

            {/* fim de tarde: raio de sol da janela e tinta dourada */}
            {fimDeTarde && (
                <g pointerEvents="none">
                    <rect width={1280} height={800} fill="#FFB060" opacity={0.18} style={{ mixBlendMode: 'multiply' }} />
                    <path d="M240 130L720 600H1060L250 330z" fill="url(#cw-raio)" style={{ mixBlendMode: 'screen' }} className="pp-respira" />
                </g>
            )}

            {/* monitor: vinte abas, depois o editor do debounce ou o contador */}
            <g ref={alvo?.('tela')}>
                <Camada svg={TELA} />
                <rect x={380} y={212} width={520} height={22} fill="#14161B" />
                {Array.from({ length: 20 }).map((_, i) => (
                    <g key={i}>
                        <rect x={382 + i * 25.8} y={215} width={24} height={17} fill={i === 13 ? '#23272F' : '#2C313B'} rx={3} />
                        <rect x={387 + i * 25.8} y={221} width={8} height={6} fill={['#FFD84A', '#6FA3F5', '#F28E8E', '#5CD68A'][i % 4]} rx={1} />
                    </g>
                ))}
                <rect x={382 + 13 * 25.8} y={215} width={24} height={2} fill="#FFD84A" />
                {tela === 'debounce' && (
                    <g fontFamily={MONO} fontSize={13.5}>
                        <rect x={480} y={234} width={250} height={274} fill="#23272F" />
                        <text x={492} y={262} fill="#D79BEA">
                            function <tspan fill="#7FB8F5">debounce</tspan>
                            <tspan fill="#A5D67B">(fn, ms) {'{'}</tspan>
                        </text>
                        <text x={492} y={286} fill="#D79BEA">
                            {'  let '}
                            <tspan fill="#A5D67B">timer;</tspan>
                        </text>
                        <text x={492} y={310} fill="#D79BEA">
                            {'  return '}
                            <tspan fill="#A5D67B">(...a) =&gt; {'{'}</tspan>
                        </text>
                        <text x={492} y={334} fill="#7FB8F5">
                            {'    clearTimeout'}
                            <tspan fill="#A5D67B">(timer);</tspan>
                        </text>
                        <rect x={688} y={322} width={8} height={16} fill="#FFE68A" className="pp-pisca" ref={alvo?.('cursor')} />
                        <rect x={730} y={234} width={170} height={274} fill="#F7F7F5" />
                        <rect x={742} y={250} width={146} height={30} fill="#FFFFFF" stroke="#B9BECA" />
                        <text x={750} y={270} fontSize={14} fill="#16191F">
                            panela|
                        </text>
                        {Array.from({ length: 6 }).map((_, i) => (
                            <rect key={i} x={746 + i * 22} y={296} width={14} height={14} fill={i === 5 ? '#5CD68A' : '#F28E8E'} rx={3} />
                        ))}
                        <text x={746} y={334} fontSize={12.5} fill="#16191F">
                            6 buscas por letra
                        </text>
                    </g>
                )}
                {tela === 'contador' && (
                    <g>
                        <rect x={730} y={234} width={170} height={274} fill="#F7F7F5" />
                        <text x={815} y={330} textAnchor="middle" fontFamily={MONO} fontWeight={600} fontSize={30} fill="#16191F">
                            hello, 2
                        </text>
                        <rect x={760} y={356} width={110} height={36} fill="#FFD84A" rx={4} />
                        <text x={815} y={380} textAnchor="middle" fontFamily={GROTESK} fontWeight={700} fontSize={15} fill="#16191F">
                            clicar
                        </text>
                        <text x={746} y={440} fontFamily={MONO} fontSize={13} fill="#1E5C3A">
                            teste: ok
                        </text>
                    </g>
                )}
                {tela === 'pronto' && (
                    <g>
                        <rect x={730} y={234} width={170} height={274} fill="#F7F7F5" />
                        <text x={746} y={276} fontFamily={MONO} fontWeight={600} fontSize={16} fill="#16191F">
                            1 busca, no fim
                        </text>
                        <rect x={746} y={296} width={14} height={14} fill="#5CD68A" rx={3} />
                        <rect x={738} y={472} width={8} height={16} fill="#16191F" className="pp-pisca" ref={alvo?.('cursor')} />
                    </g>
                )}
                <rect x={366} y={196} width={548} height={336} fill="#FFF6D8" style={{ opacity: helloFala ? 0.1 : 0, transition: 'opacity 0.4s', mixBlendMode: 'screen' }} rx={10} />
            </g>

            {/* dev de fone; a música vaza */}
            <g ref={alvo?.('cadeira')}>
                <g className="pp-digita">
                    <Camada svg={DEV} />
                </g>
            </g>
            <g aria-hidden="true" fill="#23272F">
                {[0, 1, 2].map((i) => (
                    <g key={i} className="cw-nota" style={{ animationDelay: `${i * 1.3}s` }}>
                        <path d={`M${1050 + i * 14} ${436 - i * 6}v-22l14 -4v20`} stroke="#23272F" strokeWidth={3} fill="none" />
                        <circle cx={1046 + i * 14} cy={437 - i * 6} r={5} />
                        <circle cx={1060 + i * 14} cy={433 - i * 6} r={5} />
                    </g>
                ))}
            </g>
        </g>
    );
}
