import type { ReactNode } from 'react';
import devBruto from '../../../../design/svg/dev-2005.svg?raw';
import quartoBruto from '../../../../design/svg/quarto-2005.svg?raw';
import telaBruto from '../../../../design/svg/tela-2005.svg?raw';
import type { Alvos } from '../comum/Estagio';
import { Camada, interiorDoSvg, prepararQuarto } from '../comum/svg';

const QUARTO = prepararQuarto(quartoBruto);
const DEV = interiorDoSvg(devBruto);
const TELA = interiorDoSvg(telaBruto);

const TAHOMA = 'Tahoma, Verdana, Arial, sans-serif';
const COURIER = '"Courier New", monospace';

export type TelaDaLoja = 'erros' | 'planilha' | 'sql' | 'create' | 'dobro' | 'ok' | 'explain';

/**
 * Escritório da loja virtual de utensílios, nos fundos de um galpão (2005).
 * Serve à chegada da viagem 3 (maio de 2005), à saída da viagem 4 (12 de junho, Dia dos Namorados) e às
 * duas pontes da versão 1 (maio e junho). O `natal` (guirlanda, luzinhas, 23/12) ficou sem cena que o use.
 */
export default function Loja2005({
    alvo,
    helloFala,
    tela,
    quadro,
    natal = false,
    namorados = false,
    celularVibra = false,
    imprimindo = false,
    devNaFrente = false,
    extras,
}: {
    alvo?: Alvos['alvo'];
    helloFala: boolean;
    tela: TelaDaLoja;
    /** O quadro branco já tem as três caixinhas (clientes, pedidos, itens). */
    quadro: boolean;
    natal?: boolean;
    /** Guirlanda de coração na janela e kits de jantar a dois empilhados. */
    namorados?: boolean;
    celularVibra?: boolean;
    imprimindo?: boolean;
    /** O palco desenha o dev por cima das pessoas da conversa (DevDe2005); aqui ele não aparece. */
    devNaFrente?: boolean;
    /** Detalhes que o palco acrescenta à sala (post-its, calendário, pilhas), entre a parede e o dev. */
    extras?: ReactNode;
}) {
    return (
        <g>
            <Camada svg={QUARTO} />
            <defs>
                <radialGradient id="lj-tela">
                    <stop offset="0" stopColor="#FFBE9E" stopOpacity={0.6} />
                    <stop offset="1" stopColor="#FFBE9E" stopOpacity={0} />
                </radialGradient>
                <pattern id="lj-furos" width="10" height="14" patternUnits="userSpaceOnUse">
                    <rect width="10" height="14" fill="#F7F4EA" />
                    <circle cx="5" cy="7" r="2.2" fill="#C9BD92" />
                </pattern>
            </defs>

            {/* janela: guirlanda torta no Natal */}
            {natal && (
                <g aria-hidden="true" transform="rotate(-14 154 150)">
                    <circle cx={154} cy={150} r={30} fill="none" stroke="#2F7A3E" strokeWidth={14} />
                    {[0, 50, 110, 170, 230, 300].map((a) => (
                        <circle key={a} cx={154 + 30 * Math.cos((a * Math.PI) / 180)} cy={150 + 30 * Math.sin((a * Math.PI) / 180)} r={4} fill="#D83A3A" />
                    ))}
                    <path d="M140 176l14 -8 14 8 -6 16 -8 -10 -8 10z" fill="#D83A3A" />
                </g>
            )}

            {/* janela: guirlanda de corações de papel no Dia dos Namorados */}
            {namorados && (
                <g aria-hidden="true">
                    <path d="M78 104Q154 150 230 104" fill="none" stroke="#C9332B" strokeWidth={2} />
                    {[0, 1, 2, 3, 4].map((i) => {
                        const t = (i + 0.5) / 5;
                        const cx = 78 + t * 152;
                        const cy = 104 + 4 * 46 * t * (1 - t) * 0.5 + 10;
                        return (
                            <path
                                key={i}
                                className="pp-balanca"
                                style={{ transformOrigin: `${cx}px ${cy - 10}px`, animationDelay: `${-i * 0.7}s` }}
                                d={`M${cx} ${cy + 14}l-12 -12a7 7 0 0 1 12 -9a7 7 0 0 1 12 9z`}
                                fill={i % 2 ? '#E57A8A' : '#D83A3A'}
                            />
                        );
                    })}
                </g>
            )}

            {/* estante de metal com caixas de panela */}
            <g aria-hidden="true">
                <rect x={262} y={96} width={6} height={276} fill="#7E8794" />
                <rect x={432} y={96} width={6} height={276} fill="#7E8794" />
                {[192, 286, 366].map((y) => (
                    <rect key={y} x={262} y={y} width={176} height={7} fill="#9AA3AE" />
                ))}
                {[
                    [272, 136, 74, 56, 'PANELA 5L'],
                    [352, 150, 74, 42, 'FRIGIDEIRA'],
                    [272, 238, 62, 48, 'CANECÃO'],
                    [340, 226, 88, 60, 'PRESSÃO 4,5L'],
                    [282, 330, 140, 36, 'JOGO DE FACAS'],
                ].map(([x, y, w, h, rotulo]) => (
                    <g key={rotulo as string}>
                        <rect x={x as number} y={y as number} width={w as number} height={h as number} fill="#C49A6C" />
                        <rect x={(x as number) + 4} y={(y as number) + 4} width={(w as number) - 8} height={14} fill="#E9D8B4" />
                        <text x={(x as number) + (w as number) / 2} y={(y as number) + 15} textAnchor="middle" fontFamily={TAHOMA} fontSize={9.5} fontWeight={700} fill="#5A3A1E">
                            {rotulo}
                        </text>
                        <path d={`M${(x as number) + 6} ${(y as number) + (h as number) - 8}h${(w as number) - 12}`} stroke="#9C7448" strokeWidth={2} />
                    </g>
                ))}
            </g>

            {/* kits de jantar a dois, empilhados no chão */}
            {namorados && (
                <g aria-hidden="true">
                    {[
                        [14, 594, 96, 56],
                        [22, 542, 82, 52],
                        [34, 498, 62, 44],
                    ].map(([x, y, w, h], i) => (
                        <g key={i}>
                            <rect x={x} y={y} width={w} height={h} fill="#C49A6C" stroke="#9C7448" strokeWidth={2} />
                            <path d={`M${x + w / 2} ${y}v${h}`} stroke="#D83A3A" strokeWidth={5} />
                            <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" fontFamily={TAHOMA} fontSize={9} fontWeight={700} fill="#5A3A1E" stroke="#C49A6C" strokeWidth={3} paintOrder="stroke">
                                KIT A DOIS
                            </text>
                        </g>
                    ))}
                </g>
            )}

            {/* quadro branco: pedidos do dia, depois as três caixinhas do Gustavo */}
            <g aria-hidden="true">
                <rect x={846} y={70} width={200} height={190} fill="#F7F7F2" stroke="#9AA3AE" strokeWidth={6} />
                <rect x={890} y={260} width={110} height={6} fill="#9AA3AE" />
                {quadro ? (
                    <g fontFamily={TAHOMA} fontWeight={700} fontSize={13}>
                        <rect x={860} y={88} width={78} height={34} fill="none" stroke="#2D6CA2" strokeWidth={3} />
                        <text x={899} y={110} textAnchor="middle" fill="#2D6CA2">
                            clientes
                        </text>
                        <rect x={954} y={150} width={80} height={34} fill="none" stroke="#2D6CA2" strokeWidth={3} />
                        <text x={994} y={172} textAnchor="middle" fill="#2D6CA2">
                            pedidos
                        </text>
                        <rect x={862} y={206} width={76} height={34} fill="none" stroke="#2D6CA2" strokeWidth={3} />
                        <text x={900} y={228} textAnchor="middle" fill="#2D6CA2">
                            itens
                        </text>
                        <path d="M938 105H994V150M954 178H920V206" fill="none" stroke="#FF8A4C" strokeWidth={3} />
                        <text x={968} y={238} fill="#8C1D1D" fontSize={12}>
                            DECIMAL!
                        </text>
                    </g>
                ) : (
                    <g fontFamily={TAHOMA} fontSize={13} fill="#2D6CA2">
                        <text x={860} y={98} fontWeight={700}>
                            {natal ? 'ENTREGAS ATÉ 23/12' : namorados ? 'NAMORADOS: 12/6' : 'PEDIDOS DE HOJE'}
                        </text>
                        {[0, 1, 2, 3].map((i) => (
                            <path key={i} d={`M862 ${118 + i * 26}h${120 - i * 18}`} stroke="#5A6B7E" strokeWidth={3} strokeLinecap="round" />
                        ))}
                        <text x={990} y={236} fontWeight={700} fill="#8C1D1D" fontSize={20}>
                            {natal ? '!!' : '12'}
                        </text>
                    </g>
                )}
            </g>

            {/* pôster do pinguim, colado de qualquer jeito */}
            <g aria-hidden="true" transform="rotate(4 1232 324)">
                <rect x={1196} y={268} width={74} height={110} fill="#F2F0E8" />
                <ellipse cx={1233} cy={326} rx={22} ry={30} fill="#101218" />
                <ellipse cx={1233} cy={332} rx={14} ry={22} fill="#FFFFFF" />
                <circle cx={1226} cy={310} r={3} fill="#FFFFFF" />
                <circle cx={1240} cy={310} r={3} fill="#FFFFFF" />
                <path d="M1226 318h14l-7 7z" fill="#FFB23E" />
                <path d="M1218 356h12l-4 6h-10zM1236 356h12l-2 6h-10z" fill="#FFB23E" />
                <rect x={1222} y={262} width={22} height={10} fill="#E9D8B4" opacity={0.8} />
            </g>

            {/* luzinhas de Natal no alto da parede */}
            {natal && (
                <g aria-hidden="true">
                    <path d="M260 40Q480 76 700 40T1140 40" fill="none" stroke="#2F4A2E" strokeWidth={2} />
                    {Array.from({ length: 18 }).map((_, i) => {
                        const x = 280 + i * 48;
                        const y = 40 + Math.sin((i / 17) * Math.PI * 2) * -14 + 18;
                        return (
                            <circle
                                key={i}
                                cx={x}
                                cy={y}
                                r={6}
                                fill={['#D83A3A', '#FFD84A', '#5CD68A', '#6AA8FF'][i % 4]}
                                className="pp-pisca"
                                style={{ animationDuration: `${1.2 + (i % 3) * 0.4}s`, animationDelay: `${(i % 4) * 0.2}s` }}
                            />
                        );
                    })}
                </g>
            )}

            {/* ventilador de teto */}
            <g aria-hidden="true">
                <rect x={636} y={0} width={8} height={26} fill="#5B606B" />
                <g transform="translate(640 34) scale(1 0.22)">
                    <g className="pp-gira" style={{ animationDuration: '1.1s' }}>
                        {[0, 90, 180, 270].map((a) => (
                            <rect key={a} x={0} y={-11} width={150} height={22} rx={10} fill="#E4DCC6" transform={`rotate(${a})`} />
                        ))}
                    </g>
                </g>
                <ellipse cx={640} cy={34} rx={22} ry={11} fill="#5B606B" />
            </g>

            {/* monitor de tubo, ao lado da tela plana nova, com a loja da era discada */}
            <g aria-hidden="true">
                <rect x={256} y={420} width={176} height={150} fill="#DDDDD6" rx={10} />
                <rect x={270} y={432} width={148} height={114} fill="#26282B" rx={6} />
                <rect x={278} y={440} width={132} height={98} fill="#FFFFFF" />
                <rect x={278} y={440} width={132} height={16} fill="#7A2E5D" />
                <text x={284} y={452} fontFamily={TAHOMA} fontSize={9} fill="#FFFFFF">
                    lojadamarlene.com.br
                </text>
                <text x={344} y={478} textAnchor="middle" fontFamily='"Times New Roman", serif' fontSize={14} fontWeight={700} fill="#101218">
                    Bem-vindo!
                </text>
                <rect x={300} y={488} width={88} height={8} fill="#D2D2CB" />
                <text x={344} y={526} textAnchor="middle" fontFamily={COURIER} fontSize={10} fill="#1E5C3A">
                    visitas: 004213
                </text>
                <rect x={316} y={570} width={56} height={30} fill="#C8C8C0" />
            </g>

            {/* tela plana: o "monitor cheio de janelas" */}
            <g ref={alvo?.('tela')}>
                <rect x={440} y={200} width={400} height={320} fill="url(#lj-tela)" style={{ opacity: helloFala ? 0.9 : 0.3, transition: 'opacity 0.5s' }} />
                <Camada svg={TELA} />
                {tela === 'erros' && (
                    <g fontFamily={TAHOMA}>
                        {[0, 1, 2, 3].map((i) => (
                            <g key={i} transform={`translate(${486 + i * 26} ${262 + i * 30})`}>
                                <rect width={230} height={92} fill="#F1EFE8" stroke="#1F4B73" strokeWidth={2} />
                                <rect width={230} height={20} fill="#2D6CA2" />
                                <text x={8} y={14} fontSize={11} fontWeight={700} fill="#FFFFFF">
                                    Erro no banco
                                </text>
                                <rect x={210} y={4} width={14} height={12} fill="#D83A3A" />
                                <circle cx={24} cy={46} r={11} fill="#D83A3A" />
                                <text x={24} y={51} textAnchor="middle" fontSize={14} fontWeight={700} fill="#FFFFFF">
                                    !
                                </text>
                                <text x={44} y={50} fontSize={12} fill="#101218">
                                    ERRO: conexões demais
                                </text>
                                <rect x={160} y={64} width={56} height={20} fill="#FFFFFF" stroke="#1F4B73" />
                                <text x={188} y={78} textAnchor="middle" fontSize={11} fill="#101218">
                                    OK
                                </text>
                            </g>
                        ))}
                    </g>
                )}
                {tela === 'planilha' && (
                    <g fontFamily={TAHOMA}>
                        <rect x={470} y={232} width={340} height={256} fill="#FFFFFF" />
                        <rect x={470} y={232} width={340} height={20} fill="#1E5C3A" />
                        <text x={480} y={247} fontSize={11} fontWeight={700} fill="#FFFFFF">
                            pedidos.xls
                        </text>
                        {['pedido', 'cliente', 'produto1', 'produto2', 'produto3', 'produto4', 'produto5'].map((c, i) => (
                            <g key={c}>
                                <rect x={472 + i * 48} y={256} width={47} height={20} fill="#E4E1D6" />
                                <text x={474 + i * 48} y={270} fontSize={8.5} fontWeight={700} fill="#101218">
                                    {c}
                                </text>
                            </g>
                        ))}
                        {[0, 1, 2, 3, 4, 5, 6].map((j) => (
                            <g key={j}>
                                <path d={`M472 ${296 + j * 24}h336`} stroke="#D0D3D8" />
                                {[0, 1, 2, 3, 4, 5, 6].map((i) =>
                                    i < 2 || (j * 3 + i) % 4 !== 0 ? <rect key={i} x={476 + i * 48} y={282 + j * 24} width={i < 2 ? 32 : 26} height={7} fill={i < 2 ? '#5B606B' : '#9AA3AE'} /> : null,
                                )}
                            </g>
                        ))}
                        <rect x={760} y={420} width={48} height={22} fill="#FFE08A" stroke="#C9332B" strokeWidth={2} />
                        <text x={784} y={436} textAnchor="middle" fontSize={11} fontWeight={700} fill="#8C1D1D">
                            6º?
                        </text>
                    </g>
                )}
                {tela === 'explain' && (
                    <g fontFamily={COURIER}>
                        <rect x={470} y={232} width={340} height={256} fill="#0C0F14" />
                        <rect x={470} y={232} width={340} height={16} fill="#2D6CA2" />
                        <text x={480} y={274} fontSize={13} fill="#FF9A5C">
                            sql&gt; EXPLAIN SELECT ... vencidos;
                        </text>
                        <text x={480} y={306} fontSize={13} fill="#5CD68A">
                            Index Scan using boletos_abertos
                        </text>
                        <text x={480} y={330} fontSize={13} fill="#B9BCC8">
                            {'  rows=38  (antes: Seq Scan)'}
                        </text>
                        <text x={480} y={372} fontSize={13} fill="#5CD68A">
                            20 pagamentos, 1 baixa. OK
                        </text>
                        <rect x={480} y={386} width={9} height={16} fill="#FF9A5C" className="pp-pisca" ref={alvo?.('cursor')} />
                    </g>
                )}
                {tela === 'create' && (
                    <g>
                        <rect x={470} y={232} width={340} height={256} fill="#F1EFE8" />
                        <rect x={470} y={232} width={340} height={22} fill="#2D6CA2" />
                        <text x={480} y={248} fontFamily={TAHOMA} fontSize={12} fontWeight={700} fill="#FFFFFF">
                            Consulta: hello.sql
                        </text>
                        <rect x={480} y={262} width={320} height={216} fill="#FFFFFF" stroke="#A9AEB7" />
                        <text x={490} y={290} fontFamily={COURIER} fontSize={15} fill="#4F6B4F">
                            -- loja, versão nova
                        </text>
                        <text x={490} y={316} fontFamily={COURIER} fontSize={16} fill="#1F4FA8" fontWeight={700}>
                            CREATE TABLE
                        </text>
                        <rect x={612} y={302} width={9} height={18} fill="#101218" className="pp-pisca" ref={alvo?.('cursor')} />
                    </g>
                )}
                {tela === 'dobro' && (
                    <g fontFamily={COURIER}>
                        <rect x={470} y={232} width={340} height={256} fill="#0C0F14" />
                        <rect x={470} y={232} width={340} height={16} fill="#2D6CA2" />
                        <text x={480} y={270} fontSize={14} fill="#FF9A5C">
                            sql&gt; SELECT * FROM vendas;
                        </text>
                        {[0, 1].map((i) => (
                            <g key={i}>
                                <rect x={478} y={284 + i * 30} width={324} height={24} fill="#43222A" />
                                <text x={486} y={301 + i * 30} fontSize={13} fill="#FFD0C0">
                                    {`#${4471 + i}  panela pressão 4,5L  1/1`}
                                </text>
                            </g>
                        ))}
                        <text x={480} y={372} fontSize={14} fill="#FF8A7A" className="pp-pisca" style={{ animationDuration: '0.8s' }}>
                            ESTOQUE: -1
                        </text>
                    </g>
                )}
                {tela === 'ok' && (
                    <g>
                        <rect x={470} y={232} width={340} height={256} fill="#0C0F14" />
                        <rect x={470} y={232} width={340} height={16} fill="#2D6CA2" />
                        <text x={486} y={290} fontFamily={COURIER} fontSize={15} fill="#FF9A5C">
                            sql&gt; BEGIN; ... FOR UPDATE;
                        </text>
                        <text x={486} y={330} fontFamily={COURIER} fontSize={15} fill="#5CD68A">
                            1 venda, 1 panela. OK
                        </text>
                        <rect x={486} y={344} width={9} height={16} fill="#FF9A5C" className="pp-pisca" ref={alvo?.('cursor')} />
                    </g>
                )}
            </g>

            {/* impressora matricial com papel contínuo */}
            <g aria-hidden="true" ref={alvo?.('impressora')}>
                <rect x={1072} y={560} width={150} height={36} fill="#D9D2BC" rx={6} />
                <rect x={1084} y={548} width={126} height={16} fill="#C4BCA2" rx={4} />
                <rect x={1180} y={572} width={30} height={8} fill="#5B606B" />
                <circle cx={1088} cy={578} r={3} fill="#5CD68A" className={imprimindo ? 'pp-pisca' : undefined} style={{ animationDuration: '0.3s' }} />
                <g className={imprimindo ? 'pp-sobe-desce' : undefined}>
                    <rect x={1094} y={imprimindo ? 468 : 520} width={106} height={imprimindo ? 84 : 32} fill="url(#lj-furos)" style={{ transition: 'all 1.6s ease' }} />
                    <rect x={1104} y={imprimindo ? 468 : 520} width={86} height={imprimindo ? 84 : 32} fill="#FBFAF4" style={{ transition: 'all 1.6s ease' }} />
                    {imprimindo &&
                        [0, 1].map((i) => (
                            <g key={i} fontFamily={COURIER} fontSize={8.5} fill="#22334F">
                                <text x={1108} y={482 + i * 38}>
                                    NOTA 4471
                                </text>
                                <text x={1108} y={494 + i * 38}>
                                    PANELA PRESSAO
                                </text>
                                <path d={`M1106 ${500 + i * 38}h80`} stroke="#22334F" strokeDasharray="2 2" />
                            </g>
                        ))}
                </g>
            </g>

            {/* rádio de pilha no Natal */}
            {natal && (
                <g aria-hidden="true">
                    <rect x={1196} y={384} width={52} height={34} fill="#8C1D1D" rx={5} />
                    <circle cx={1212} cy={402} r={9} fill="#5A1414" />
                    <rect x={1226} y={392} width={16} height={6} fill="#FFE08A" />
                    <path d="M1240 384l10 -26" stroke="#5B606B" strokeWidth={2} />
                    <path d="M1206 370q4 -8 10 0M1218 362q5 -10 12 0" fill="none" stroke="#7CCB8A" strokeWidth={2} className="pp-flutua" />
                </g>
            )}

            {/* copo de café de plástico com vapor */}
            <g aria-hidden="true">
                <path d="M420 650h34l-4 44h-26z" fill="#F7F7F2" />
                <rect x={418} y={646} width={38} height={6} fill="#E4E1D6" />
                <path d="M430 638q-6 -10 0 -20" fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" className="pp-vapor" />
                <path d="M442 638q6 -12 0 -24" fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" className="pp-vapor" style={{ animationDelay: '1.4s' }} />
            </g>

            {/* celular de teclinha em cima da mesa */}
            <g aria-hidden="true" ref={alvo?.('celular')}>
                <g className={celularVibra ? 'pp-vibra' : undefined} style={{ animationDuration: '1.4s' }}>
                    <g transform="translate(0 -80) rotate(-12 270 730)">
                        <rect x={250} y={690} width={42} height={84} fill="#3A3D45" rx={8} />
                        <rect x={256} y={698} width={30} height={26} fill={celularVibra ? '#B7D3A0' : '#8FA383'} />
                        {celularVibra && <rect x={259} y={702} width={22} height={4} fill="#2A3A22" />}
                        {Array.from({ length: 9 }).map((_, i) => (
                            <rect key={i} x={257 + (i % 3) * 10} y={734 + Math.floor(i / 3) * 11} width={7} height={6} fill="#9AA0B0" rx={2} />
                        ))}
                    </g>
                </g>
                {celularVibra && (
                    <g stroke="#FFB23E" strokeWidth={3} fill="none" strokeLinecap="round" className="pp-respira" style={{ animationDuration: '0.7s' }}>
                        <path d="M236 632q-8 12 0 24M226 626q-12 18 0 36" />
                        <path d="M306 620q8 12 0 24M316 614q12 18 0 36" />
                    </g>
                )}
            </g>

            {extras}

            {/* dev (na conversa, ele vem para a frente das pessoas: o palco o desenha por cima, com DevDe2005) */}
            {devNaFrente ? null : <DevDe2005 alvo={alvo} />}
        </g>
    );
}

/** O dev de 2005, de costas, digitando. */
export function DevDe2005({ alvo }: { alvo?: (nome: string) => (el: Element | null) => void }) {
    return (
        <g ref={alvo?.('cadeira')}>
            <g className="pp-digita">
                <Camada svg={DEV} />
            </g>
        </g>
    );
}
