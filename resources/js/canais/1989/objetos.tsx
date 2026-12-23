/**
 * Objetos da mesa de 1989, desenhados a partir de design/svg/quarto-1989.svg e pc-1989.svg
 * (mesmas cores e proporções). Todos são decorativos: o texto que importa está fora deles.
 */
import type { Papel } from './modelo';

/** O que a tela do PC mostra: o editor de C com o pedido, ou o correio da BBS que acabou de chegar. */
export interface TelaDoPc {
    modo: 'editor' | 'correio';
    linhas: string[];
}

/** O PC de 1989: gabinete deitado, monitor bege e a tela azul do editor de C. */
export function Pc({ tela }: { tela: TelaDoPc }) {
    const correio = tela.modo === 'correio';
    const linhas = tela.linhas.slice(0, 8);
    return (
        <svg className="c89-obj c89-pc" viewBox="390 196 500 500" aria-hidden="true" data-modo={tela.modo}>
            <rect x="400" y="532" width="480" height="68" fill="#D8D2BE" />
            <rect x="690" y="548" width="160" height="12" fill="#6B6656" />
            <rect x="762" y="551" width="22" height="6" fill="#2B2A25" />
            <rect x="424" y="560" width="60" height="8" fill="#8B8470" />
            <rect x="424" y="576" width="12" height="8" fill="#55FF55" />
            <rect x="560" y="512" width="160" height="20" fill="#B5AE97" />
            <rect x="455" y="212" width="370" height="300" fill="#E6E0CD" />
            <rect x="486" y="238" width="308" height="244" fill="#2B2A25" />
            <rect x="500" y="250" width="280" height="220" fill={correio ? '#000000' : '#0000A8'} />
            {correio ? (
                <>
                    <rect x="500" y="250" width="280" height="18" fill="#00A8A8" />
                    <text x="508" y="264" fontFamily="VT323, monospace" fontSize="17" fill="#000000">
                        TOCA BBS · CORREIO
                    </text>
                </>
            ) : (
                <>
                    <rect x="500" y="250" width="280" height="14" fill="#A8A8A8" />
                    <rect x="500" y="456" width="280" height="14" fill="#A8A8A8" />
                    <rect x="508" y="272" width="264" height="178" fill="none" stroke="#E8E8E8" strokeWidth="2" />
                    <rect x="516" y="265" width="62" height="14" fill="#0000A8" />
                    <text x="520" y="277" fontFamily="VT323, monospace" fontSize="16" fill="#FFFFFF">
                        HELLO.C
                    </text>
                </>
            )}
            <g fontFamily="VT323, monospace" fontSize="17">
                {linhas.map((l, i) => (
                    <text key={i} x="518" y={(correio ? 290 : 298) + i * 19} fill={correio ? (i === 0 ? '#FFFF55' : '#E8E8E8') : i === 0 ? '#55FF55' : '#FFFF55'}>
                        {l}
                    </text>
                ))}
                <rect
                    className="c89-cursor"
                    x="518"
                    y={(correio ? 290 : 298) + Math.min(linhas.length, 7) * 19 - 13}
                    width="9"
                    height="15"
                    fill={correio ? '#E8E8E8' : '#FFFF55'}
                />
            </g>
            <rect x="440" y="632" width="360" height="46" fill="#D8D2BE" />
            {[0, 1, 2].map((l) =>
                Array.from({ length: 14 }, (_, c) => <rect key={`${l}-${c}`} x={450 + c * 24.3} y={640 + l * 11} width="21.3" height="8" fill="#F5F0E0" />),
            )}
        </svg>
    );
}

/** Modem externo de 2400 bps, com os LEDs que piscam quando chega correio. */
export function Modem({ recebendo }: { recebendo: boolean }) {
    return (
        <svg className="c89-obj c89-modem" viewBox="0 0 170 64" aria-hidden="true" data-recebendo={recebendo || undefined}>
            <rect x="4" y="12" width="162" height="44" fill="#D8D2BE" />
            <rect x="4" y="12" width="162" height="8" fill="#E6E0CD" />
            <rect x="14" y="30" width="142" height="16" fill="#6B6656" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
                <rect
                    key={i}
                    className={`c89-led c89-led-${i}`}
                    x={24 + i * 22}
                    y="35"
                    width="9"
                    height="6"
                    fill={i === 0 || (recebendo && i > 1) ? '#55FF55' : '#2B2A25'}
                />
            ))}
            <rect x="14" y="56" width="20" height="6" fill="#8B8470" />
            <rect x="136" y="56" width="20" height="6" fill="#8B8470" />
        </svg>
    );
}

/** Aparelho de fax: o papel térmico sai por cima, enrolando. */
export function Fax({ recebendo, papel = false }: { recebendo: boolean; papel?: boolean }) {
    return (
        <svg className="c89-obj c89-fax" viewBox="0 0 240 200" aria-hidden="true" data-recebendo={recebendo || undefined}>
            {(papel || recebendo) && (
                <g className="c89-fax-papel">
                    <path d="M58 104V30Q58 6 82 6H176V104Z" fill="#F5F0E0" />
                    <path d="M58 30Q58 6 82 6Q70 14 70 30Z" fill="#E6E0CD" />
                    <g fill="#8B8470">
                        <rect x="78" y="34" width="84" height="3" />
                        <rect x="78" y="46" width="64" height="3" />
                        <rect x="78" y="58" width="78" height="3" />
                        <rect x="78" y="70" width="50" height="3" />
                        <rect x="78" y="82" width="70" height="3" />
                    </g>
                </g>
            )}
            <path d="M14 192L30 100H210L226 192Z" fill="#D8D2BE" />
            <rect x="30" y="96" width="180" height="14" fill="#E6E0CD" />
            <rect x="52" y="100" width="130" height="6" fill="#2B2A25" />
            <rect x="140" y="124" width="62" height="18" fill="#A8A8A8" />
            <rect x="146" y="130" width="34" height="5" fill="#2B2A25" />
            {[0, 1, 2].map((l) =>
                [0, 1, 2].map((c) => <rect key={`${l}-${c}`} x={146 + c * 18} y={150 + l * 12} width="14" height="8" fill="#6B6656" />),
            )}
            <rect x="40" y="128" width="86" height="8" fill="#B5AE97" />
            <rect x="40" y="144" width="86" height="8" fill="#B5AE97" />
            <circle cx="52" cy="176" r="5" fill={recebendo ? '#55FF55' : '#6B6656'} className="c89-fax-luz" />
            <rect x="14" y="190" width="212" height="6" fill="#8B8470" />
        </svg>
    );
}

/** Telefone de teclas, bege. Sacode quando toca; com `fora` o fone fica no ar. */
export function Telefone({ tocando, fora = false }: { tocando: boolean; fora?: boolean }) {
    return (
        <svg className="c89-obj c89-telefone" viewBox="0 0 220 190" aria-hidden="true" data-tocando={tocando || undefined}>
            <g className="c89-telefone-corpo">
                <path d="M30 182L44 80H176L190 182Z" fill="#D8D2BE" />
                <path d="M50 182L60 100H160L170 182Z" fill="#B5AE97" />
                {[0, 1, 2, 3].map((l) =>
                    [0, 1, 2].map((c) => <rect key={`${l}-${c}`} x={78 + c * 22} y={110 + l * 17} width="18" height="12" fill="#F5F0E0" />),
                )}
            </g>
            <g className="c89-telefone-fone" transform={fora ? 'translate(18 -34) rotate(-14 110 60)' : undefined}>
                <path d="M24 66Q22 44 46 40H174Q198 44 196 66L184 82Q172 74 160 76L152 64H68L60 76Q48 74 36 82Z" fill="#E6E0CD" />
                <rect x="64" y="50" width="92" height="10" fill="#B5AE97" />
            </g>
            {tocando && (
                <g className="c89-telefone-tremor" stroke="#FFB23E" strokeWidth="5" strokeLinecap="square" fill="none">
                    <path d="M10 48Q2 64 10 80" />
                    <path d="M210 48Q218 64 210 80" />
                </g>
            )}
        </svg>
    );
}

/** Impressora matricial do laboratório, com formulário contínuo saindo por cima. */
export function Impressora({ imprimindo }: { imprimindo: boolean }) {
    return (
        <svg className="c89-obj c89-impressora" viewBox="0 0 360 250" aria-hidden="true" data-imprimindo={imprimindo || undefined}>
            <g className="c89-impressora-papel">
                <rect x="62" y="0" width="236" height="120" fill="#F5F0E0" />
                {[0, 1, 2, 3].map((i) => (
                    <rect key={i} x="82" y={8 + i * 30} width="196" height="14" fill="#E6E0CD" />
                ))}
                {Array.from({ length: 8 }, (_, i) => (
                    <g key={i} fill="#8B8470">
                        <circle cx="71" cy={8 + i * 15} r="3" />
                        <circle cx="289" cy={8 + i * 15} r="3" />
                    </g>
                ))}
                <g fill="#6B6656">
                    <rect x="92" y="96" width="120" height="3" />
                    <rect x="92" y="104" width="150" height="3" />
                    <rect x="92" y="112" width="90" height="3" />
                </g>
            </g>
            <rect x="20" y="110" width="320" height="110" fill="#D8D2BE" />
            <rect x="20" y="110" width="320" height="22" fill="#E6E0CD" />
            <rect x="52" y="118" width="256" height="10" fill="#6B6656" />
            <rect className="c89-impressora-cabeca" x="70" y="114" width="26" height="18" fill="#2B2A25" />
            <rect x="200" y="186" width="120" height="22" fill="#B5AE97" />
            <circle cx="216" cy="197" r="4" fill={imprimindo ? '#55FF55' : '#6B6656'} />
            <rect x="232" y="192" width="22" height="10" fill="#6B6656" />
            <rect x="260" y="192" width="22" height="10" fill="#6B6656" />
            <rect x="288" y="192" width="22" height="10" fill="#6B6656" />
            <rect x="40" y="194" width="120" height="6" fill="#B5AE97" />
            <rect x="20" y="220" width="320" height="10" fill="#8B8470" />
        </svg>
    );
}

const NOMES_DOS_MESES = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];

/** Folhinha de 1989 do mês da conversa, com o dia de hoje marcado. */
export function Folhinha({ mes, dia }: { mes: number; dia: number }) {
    const primeiro = new Date(1989, mes, 1).getDay(); // domingo = 0
    const dias = new Date(1989, mes + 1, 0).getDate();
    return (
        <svg className="c89-obj c89-folhinha" viewBox="0 0 150 196" aria-hidden="true">
            <rect x="73" y="0" width="4" height="12" fill="#2B2A25" />
            <rect x="6" y="10" width="138" height="182" fill="#F5F0E0" />
            <rect x="6" y="10" width="138" height="38" fill="#2F4A7D" />
            <text x="75" y="35" textAnchor="middle" fontFamily="VT323, monospace" fontSize="20" fill="#F5F0E0">
                {NOMES_DOS_MESES[mes]} 1989
            </text>
            {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
                <text key={i} x={20 + i * 18.5} y="64" textAnchor="middle" fontFamily="VT323, monospace" fontSize="15" fill={i === 0 ? '#8C0000' : '#6B6656'}>
                    {d}
                </text>
            ))}
            {Array.from({ length: dias }, (_, i) => {
                const p = primeiro + i;
                const x = 20 + (p % 7) * 18.5;
                const y = 82 + Math.floor(p / 7) * 18;
                return (
                    <g key={i}>
                        {i + 1 === dia && <rect x={x - 9} y={y - 13} width="18" height="17" fill="none" stroke="#C2410C" strokeWidth="2" />}
                        <text x={x} y={y} textAnchor="middle" fontFamily="VT323, monospace" fontSize="15" fill={p % 7 === 0 ? '#8C0000' : '#2B2A25'}>
                            {i + 1}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
}

/** Caixa de disquetes de 5¼ com etiqueta à mão, em pé, e o livro achado no sebo embaixo. */
export function Disquetes() {
    const etiquetas = ['BOLETINS', 'PARES.C', 'CÓPIA'];
    return (
        <svg className="c89-obj c89-disquetes" viewBox="0 0 300 250" aria-hidden="true">
            {etiquetas.map((e, i) => (
                <g key={e} transform={`translate(${60 + i * 14} ${8 + i * 32})`}>
                    <rect x="0" y="0" width="120" height="120" fill="#2B2A25" stroke="#6B6656" strokeWidth="2" />
                    <rect x="10" y="6" width="100" height="24" fill="#F5F0E0" />
                    <text x="16" y="24" fontFamily="'IBM Plex Mono', monospace" fontSize="14" fontWeight="600" fill="#2F4A7D">
                        {e}
                    </text>
                    <circle cx="60" cy="72" r="15" fill="#6B6656" />
                </g>
            ))}
            {/* frente da caixa */}
            <rect x="40" y="118" width="220" height="76" fill="#8B8470" />
            <rect x="40" y="118" width="220" height="8" fill="#B5AE97" />
            <rect x="40" y="186" width="220" height="8" fill="#6B6656" />
            <rect x="104" y="140" width="92" height="30" fill="#F5F0E0" />
            <text x="150" y="161" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="15" fontWeight="600" fill="#2F4A7D">
                LAB · 89
            </text>
            {/* livro do sebo, deitado embaixo */}
            <rect x="6" y="196" width="290" height="40" fill="#7D2F3A" />
            <rect x="6" y="196" width="290" height="7" fill="#5E3B32" />
            <rect x="20" y="210" width="128" height="16" fill="#F5F0E0" />
            <text x="26" y="223" fontFamily="VT323, monospace" fontSize="16" fill="#2B2A25">
                LINGUAGEM C
            </text>
            <rect x="226" y="206" width="58" height="22" fill="#FFE08A" />
            <text x="255" y="222" textAnchor="middle" fontFamily="VT323, monospace" fontSize="16" fill="#2B2A25">
                NCz$ 4
            </text>
        </svg>
    );
}

/** A caneca do quarto, com o h do Hello. */
export function Caneca() {
    return (
        <svg className="c89-obj c89-caneca" viewBox="940 600 110 90" aria-hidden="true">
            <path d="M1010 620q30 -4 30 20t-30 22" fill="none" stroke="#F2F0E8" strokeWidth="9" />
            <rect x="948" y="608" width="64" height="72" fill="#F2F0E8" />
            <text x="966" y="658" fontFamily="'IBM Plex Mono', monospace" fontSize="36" fontWeight="600" fill="#101218">
                h
            </text>
        </svg>
    );
}

/** Ícones mínimos para a pilha, um por objeto. */
export function IconeDoPapel({ papel }: { papel: Papel }) {
    switch (papel) {
        case 'bbs':
            return (
                <svg className="c89-icone" viewBox="0 0 28 28" aria-hidden="true">
                    <rect x="2" y="4" width="24" height="18" fill="#000000" stroke="#A8A8A8" strokeWidth="2" />
                    <rect x="3" y="5" width="22" height="4" fill="#00A8A8" />
                    <path d="M6 13H18M6 17H14" stroke="#FFFF55" strokeWidth="2" />
                    <rect x="10" y="22" width="8" height="4" fill="#A8A8A8" />
                </svg>
            );
        case 'fax':
            return (
                <svg className="c89-icone" viewBox="0 0 28 28" aria-hidden="true">
                    <path d="M6 24V7Q6 3 10 3H22V24Z" fill="#F5F0E0" stroke="#8B8470" strokeWidth="1.5" />
                    <path d="M10 9H19M10 13H17M10 17H19" stroke="#6B6656" strokeWidth="1.6" />
                    <rect x="3" y="22" width="22" height="4" fill="#B5AE97" />
                </svg>
            );
        case 'telefone':
            return (
                <svg className="c89-icone" viewBox="0 0 28 28" aria-hidden="true">
                    <path d="M3 12Q3 6 9 6H19Q25 6 25 12L22 14Q20 12 18 13L17 10H11L10 13Q8 12 6 14Z" fill="#B5AE97" />
                    <path d="M6 25L8 15H20L22 25Z" fill="#D8D2BE" stroke="#8B8470" />
                    <path d="M11 19H17M11 22H17" stroke="#6B6656" strokeWidth="1.5" />
                </svg>
            );
        case 'bilhete':
            return (
                <svg className="c89-icone" viewBox="0 0 28 28" aria-hidden="true">
                    <path d="M3 4H11Q14 9 17 4H25V25H3Z" fill="#F5F0E0" stroke="#8B8470" strokeWidth="1.5" />
                    <path d="M7 14H21M7 18H18M7 22H14" stroke="#2F4A7D" strokeWidth="1.6" />
                </svg>
            );
        case 'listagem':
            return (
                <svg className="c89-icone" viewBox="0 0 28 28" aria-hidden="true">
                    <rect x="3" y="2" width="22" height="24" fill="#F5F0E0" />
                    <rect x="7" y="6" width="14" height="4" fill="#E6E0CD" />
                    <rect x="7" y="16" width="14" height="4" fill="#E6E0CD" />
                    <rect x="9" y="11" width="12" height="3" fill="#8C0000" />
                    {[5, 10, 15, 20].map((y) => (
                        <g key={y} fill="#8B8470">
                            <circle cx="5" cy={y + 1} r="1.1" />
                            <circle cx="23" cy={y + 1} r="1.1" />
                        </g>
                    ))}
                </svg>
            );
        default:
            return (
                <svg className="c89-icone" viewBox="0 0 28 28" aria-hidden="true">
                    <rect x="4" y="2" width="20" height="24" fill="#F2F0E8" stroke="#8B8470" strokeWidth="1.2" />
                    <rect x="7" y="5" width="14" height="4" fill="#2F4A7D" />
                    <path d="M7 13H21M7 17H21M7 21H16" stroke="#6B6656" strokeWidth="1.5" />
                </svg>
            );
    }
}
