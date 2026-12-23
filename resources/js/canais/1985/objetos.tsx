/**
 * Objetos da mesa de 1985, desenhados a partir de design/svg/quarto-1985.svg e pc-1985.svg
 * (mesmas cores e proporções). Todos são decorativos: o texto que importa está fora deles.
 */

/** O micro nacional bege com o monitor de fósforo verde. A tela mostra o pedido da mensagem aberta. */
export function Micro({ linhas }: { linhas: string[] }) {
    return (
        <svg className="c85-obj c85-micro" viewBox="420 220 440 470" aria-hidden="true">
            <rect x="430" y="512" width="420" height="88" fill="#CDBF98" rx="4" />
            <rect x="660" y="530" width="170" height="14" fill="#4B4433" />
            <rect x="660" y="558" width="170" height="14" fill="#4B4433" />
            <rect x="742" y="534" width="20" height="6" fill="#2B2A25" />
            <rect x="742" y="562" width="20" height="6" fill="#2B2A25" />
            <rect x="452" y="560" width="22" height="12" fill="#5CFF8F" />
            <rect x="560" y="494" width="160" height="18" fill="#A89B76" />
            <rect x="480" y="236" width="320" height="258" fill="#DCCFA8" rx="10" />
            <rect x="515" y="260" width="250" height="200" fill="#2B2A25" rx="12" />
            <rect x="530" y="275" width="220" height="170" fill="#07130B" rx="6" />
            <g className="c85-fosforo" fontFamily="VT323, monospace" fontSize="22" fill="#4FD977">
                {linhas.slice(0, 6).map((l, i) => (
                    <text key={i} x="540" y={300 + i * 24} fill={i === 0 ? '#4FD977' : '#D8FFE3'}>
                        {l}
                    </text>
                ))}
                <rect className="c85-cursor" x="540" y={300 + Math.min(linhas.length, 6) * 24 - 16} width="10" height="16" fill="#4FD977" />
            </g>
            <rect x="455" y="610" width="370" height="46" fill="#CDBF98" rx="5" />
            {[0, 1, 2].map((l) =>
                Array.from({ length: 14 }, (_, c) => (
                    <rect key={`${l}-${c}`} x={465 + c * 25} y={618 + l * 11} width="22" height="8" fill="#F0E7C8" rx="1" />
                )),
            )}
        </svg>
    );
}

/** Impressora matricial de 80 colunas, com o formulário contínuo saindo por cima. */
export function Impressora({ imprimindo }: { imprimindo: boolean }) {
    return (
        <svg className="c85-obj c85-impressora" viewBox="0 0 360 250" aria-hidden="true" data-imprimindo={imprimindo || undefined}>
            {/* papel saindo, zebrado, com os furos laterais */}
            <g className="c85-impressora-papel">
                <rect x="62" y="0" width="236" height="120" fill="#F2F0E8" />
                {[0, 1, 2, 3].map((i) => (
                    <rect key={i} x="82" y={8 + i * 30} width="196" height="14" fill="#DCE6F5" />
                ))}
                {Array.from({ length: 8 }, (_, i) => (
                    <g key={i} fill="#6B4A32">
                        <circle cx="71" cy={8 + i * 15} r="3" />
                        <circle cx="289" cy={8 + i * 15} r="3" />
                    </g>
                ))}
                <path d="M80 0V120M280 0V120" stroke="#CDBF98" strokeWidth="1.5" strokeDasharray="3 3" />
                <g className="c85-impressora-linhas" fill="#4B4433">
                    <rect x="92" y="96" width="120" height="3" />
                    <rect x="92" y="104" width="150" height="3" />
                    <rect x="92" y="112" width="90" height="3" />
                </g>
            </g>
            {/* corpo */}
            <rect x="20" y="110" width="320" height="110" fill="#CDBF98" rx="8" />
            <rect x="20" y="110" width="320" height="22" fill="#DCCFA8" rx="8" />
            <rect x="52" y="118" width="256" height="10" fill="#4B4433" rx="2" />
            {/* cabeça de impressão */}
            <rect className="c85-impressora-cabeca" x="70" y="114" width="26" height="18" fill="#2B2A25" rx="2" />
            {/* tratores */}
            <rect x="30" y="140" width="22" height="40" fill="#A89B76" rx="3" />
            <rect x="308" y="140" width="22" height="40" fill="#A89B76" rx="3" />
            {/* painel */}
            <rect x="200" y="186" width="120" height="22" fill="#A89B76" rx="3" />
            <circle cx="216" cy="197" r="4" fill={imprimindo ? '#5CFF8F' : '#4B4433'} />
            <rect x="232" y="192" width="22" height="10" fill="#4B4433" rx="2" />
            <rect x="260" y="192" width="22" height="10" fill="#4B4433" rx="2" />
            <rect x="288" y="192" width="22" height="10" fill="#4B4433" rx="2" />
            <rect x="40" y="194" width="120" height="6" fill="#A89B76" />
            <rect x="20" y="220" width="320" height="10" fill="#A89B76" rx="3" />
        </svg>
    );
}

/** Telefone de disco. Sacode quando toca; com `fora` o fone fica no ar. */
export function Telefone({ tocando, fora = false }: { tocando: boolean; fora?: boolean }) {
    return (
        <svg className="c85-obj c85-telefone" viewBox="0 0 220 190" aria-hidden="true" data-tocando={tocando || undefined}>
            <g className="c85-telefone-corpo">
                <path d="M30 180L46 86Q50 70 66 70H154Q170 70 174 86L190 180Z" fill="#7D2F3A" />
                <path d="M46 180L58 98Q60 90 70 90H150Q160 90 162 98L174 180Z" fill="#8C1D1D" />
                <circle cx="110" cy="136" r="38" fill="#EFE3C2" />
                {Array.from({ length: 10 }, (_, i) => {
                    const a = ((-60 + i * 28) * Math.PI) / 180;
                    return <circle key={i} cx={110 + Math.cos(a) * 26} cy={136 + Math.sin(a) * 26} r="6" fill="#7D2F3A" />;
                })}
                <circle cx="110" cy="136" r="11" fill="#F2F0E8" stroke="#7D2F3A" strokeWidth="2" />
                <path d="M140 108L152 100" stroke="#2B2A25" strokeWidth="3" strokeLinecap="round" />
            </g>
            <g className="c85-telefone-fone" transform={fora ? 'translate(18 -34) rotate(-14 110 50)' : undefined}>
                <path d="M26 58Q24 34 50 30H170Q196 34 194 58L182 70Q170 62 158 64L150 52H70L62 64Q50 62 38 70Z" fill="#7D2F3A" />
                <rect x="66" y="40" width="88" height="12" fill="#8C1D1D" rx="6" />
            </g>
            {tocando && (
                <g className="c85-telefone-tremor" stroke="#FFB23E" strokeWidth="5" strokeLinecap="round" fill="none">
                    <path d="M12 40Q4 56 12 72" />
                    <path d="M208 40Q216 56 208 72" />
                </g>
            )}
        </svg>
    );
}

/** A caneca do quarto, com o h do Hello. */
export function Caneca() {
    return (
        <svg className="c85-obj c85-caneca" viewBox="940 600 110 90" aria-hidden="true">
            <path d="M1010 620q30 -4 30 20t-30 22" fill="none" stroke="#F2F0E8" strokeWidth="9" />
            <rect x="948" y="608" width="64" height="72" fill="#F2F0E8" rx="6" />
            <rect x="954" y="612" width="52" height="6" fill="#6B4A32" rx="3" />
            <text x="966" y="658" fontFamily="'IBM Plex Mono', monospace" fontSize="36" fontWeight="600" fill="#101218">
                h
            </text>
        </svg>
    );
}

export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** Folhinha de 1985: o mês e o dia vêm das mensagens (o calendário é de verdade, janeiro de 1985 começou numa terça). */
export function Folhinha({ dia, mes = 2 }: { dia: number; mes?: number }) {
    const primeiro = new Date(1985, mes, 1).getDay(); // domingo = 0
    const dias = new Date(1985, mes + 1, 0).getDate();
    return (
        <svg className="c85-obj c85-folhinha" viewBox="0 0 150 190" aria-hidden="true">
            <rect x="73" y="0" width="4" height="12" fill="#2B2A25" />
            <rect x="6" y="10" width="138" height="176" fill="#EFE3C2" />
            <rect x="6" y="10" width="138" height="40" fill="#8C1D1D" />
            <text x="75" y="38" textAnchor="middle" fontFamily="VT323, monospace" fontSize="24" fill="#F2F0E8">
                {MESES[mes].toUpperCase()} 1985
            </text>
            {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
                <text key={i} x={20 + i * 18.5} y="66" textAnchor="middle" fontFamily="VT323, monospace" fontSize="15" fill={i === 0 ? '#8C1D1D' : '#4B4433'}>
                    {d}
                </text>
            ))}
            {Array.from({ length: dias }, (_, i) => {
                const p = primeiro + i;
                const x = 20 + (p % 7) * 18.5;
                const y = 84 + Math.floor(p / 7) * 18;
                return (
                    <g key={i}>
                        {i + 1 === dia && <circle cx={x} cy={y - 5} r="9" fill="none" stroke="#22334F" strokeWidth="2" />}
                        <text x={x} y={y} textAnchor="middle" fontFamily="VT323, monospace" fontSize="15" fill={p % 7 === 0 ? '#8C1D1D' : '#2A2620'}>
                            {i + 1}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
}

/** Ícones mínimos para a pilha: memorando com furos, bilhete, recado de ligação. */
export function IconeDoPapel({ papel }: { papel: 'memorando' | 'listagem' | 'bilhete' | 'telefone' }) {
    if (papel === 'bilhete') {
        return (
            <svg className="c85-icone" viewBox="0 0 28 28" aria-hidden="true">
                <rect x="3" y="3" width="22" height="22" fill="#FFE08A" />
                <rect x="3" y="3" width="22" height="5" fill="#FFD98A" />
                <path d="M7 13H21M7 17H18M7 21H15" stroke="#22334F" strokeWidth="1.6" />
            </svg>
        );
    }
    if (papel === 'telefone') {
        return (
            <svg className="c85-icone" viewBox="0 0 28 28" aria-hidden="true">
                <path d="M4 12Q4 6 10 6H18Q24 6 24 12L21 14Q19 12 17 13L16 10H12L11 13Q9 12 7 14Z" fill="#7D2F3A" />
                <path d="M7 24L9 16H19L21 24Z" fill="#8C1D1D" />
            </svg>
        );
    }
    return (
        <svg className="c85-icone" viewBox="0 0 28 28" aria-hidden="true">
            <rect x="3" y="2" width="22" height="24" fill="#F2F0E8" />
            <rect x="7" y={papel === 'listagem' ? 6 : 9} width="14" height="4" fill="#DCE6F5" />
            <rect x="7" y="16" width="14" height="4" fill="#DCE6F5" />
            {[5, 10, 15, 20].map((y) => (
                <g key={y} fill="#6B4A32">
                    <circle cx="5" cy={y + 1} r="1.1" />
                    <circle cx="23" cy={y + 1} r="1.1" />
                </g>
            ))}
            {papel === 'listagem' && <rect x="9" y="11" width="12" height="3" fill="#8C1D1D" />}
        </svg>
    );
}

/** O caderno de sempre, aberto, com o hello à mão e a caneta em cima. */
export function Caderno() {
    return (
        <svg className="c85-obj c85-caderno" viewBox="0 0 300 220" aria-hidden="true">
            <path d="M10 20L150 30L290 20V206L150 214L10 206Z" fill="#2B2A25" />
            <path d="M18 14L148 24V204L18 196Z" fill="#FBF7EA" />
            <path d="M152 24L282 14V196L152 204Z" fill="#FBF7EA" />
            {Array.from({ length: 9 }, (_, i) => (
                <g key={i} stroke="#A9BEDD" strokeWidth="1.5">
                    <path d={`M18 ${46 + i * 18}L148 ${54 + i * 18}`} />
                    <path d={`M152 ${54 + i * 18}L282 ${46 + i * 18}`} />
                </g>
            ))}
            <path d="M40 18V198" stroke="#E08A7A" strokeWidth="2" />
            <path d="M174 26V202" stroke="#E08A7A" strokeWidth="2" />
            <path d="M150 24V206" stroke="#A89B76" strokeWidth="3" />
            <text x="52" y="62" fontFamily="'IBM Plex Mono', monospace" fontSize="17" fontWeight="500" fill="#22334F" transform="rotate(3 52 62)">
                hello, world
            </text>
            <text x="52" y="98" fontFamily="'IBM Plex Mono', monospace" fontSize="13" fill="#22334F" transform="rotate(3 52 98)">
                DW = 2 bytes!
            </text>
            <text x="186" y="70" fontFamily="'IBM Plex Mono', monospace" fontSize="13" fill="#22334F" transform="rotate(-3 186 70)">
                SI += 2
            </text>
            <text x="186" y="104" fontFamily="'IBM Plex Mono', monospace" fontSize="13" fill="#22334F" transform="rotate(-3 186 104)">
                LOOP: CX--
            </text>
            <g transform="rotate(-28 210 170)">
                <rect x="140" y="164" width="150" height="10" fill="#2F4A7D" rx="2" />
                <path d="M290 164L306 169L290 174Z" fill="#EFE3C2" />
                <rect x="140" y="164" width="22" height="10" fill="#22334F" rx="2" />
            </g>
        </svg>
    );
}
