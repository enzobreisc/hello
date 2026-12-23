/* Objetos do coworking de 2015, desenhados a partir de design/svg/quarto-2015.svg (mesmas cores, mesmo traço chapado). */

/** Janela de dia, com os prédios do quarto de 2015. */
export function Janela() {
    return (
        <svg className="c15-obj c15-janela" viewBox="48 110 212 242" aria-hidden="true">
            <rect x="56" y="110" width="196" height="236" fill="#EFE9DA" />
            <rect x="68" y="122" width="172" height="212" fill="rgb(156,204,236)" />
            <rect x="146" y="190" width="30" height="144" fill="#596088" />
            <rect x="92" y="176" width="30" height="158" fill="#525880" />
            <rect x="176" y="206" width="30" height="128" fill="#4C5276" />
            <rect x="118" y="232" width="30" height="102" fill="#444A6A" />
            <rect x="208" y="250" width="28" height="84" fill="#444A6A" />
            <rect x="72" y="268" width="40" height="66" fill="#3A3F5C" />
            <path d="M66 268L92 246L118 268z" fill="#5E3B32" />
            <g fill="#D5D8DB">
                {[200, 218, 236, 254, 272, 290, 308].map((y) => (
                    <rect key={y} x="152" y={y} width="5" height="6" />
                ))}
                {[186, 204, 222, 240, 258, 276, 294, 312].map((y) => (
                    <rect key={y} x="98" y={y} width="5" height="6" />
                ))}
            </g>
            <rect x="151" y="122" width="6" height="212" fill="#EFE9DA" />
            <rect x="68" y="224" width="172" height="6" fill="#EFE9DA" />
            <rect x="48" y="340" width="212" height="12" fill="#EFE9DA" />
        </svg>
    );
}

/** O quadro branco do coworking: "DEBOUNCE?" riscado três vezes, como na chegada de 2015. */
export function QuadroBranco() {
    return (
        <svg className="c15-obj c15-quadro-branco" viewBox="0 0 420 220" aria-hidden="true">
            <rect x="0" y="0" width="420" height="206" fill="#A9AEB7" rx="4" />
            <rect x="8" y="8" width="404" height="190" fill="#FFFFFF" rx="2" />
            <rect x="140" y="206" width="140" height="10" fill="#8D929B" rx="2" />
            <rect x="160" y="200" width="22" height="6" fill="#2F4A7D" rx="2" />
            <rect x="188" y="200" width="22" height="6" fill="#C2410C" rx="2" />
            <g fontFamily="'Space Grotesk', sans-serif" fontWeight="700" fill="#2F4A7D">
                <text x="28" y="52" fontSize="30">DEBOUNCE?</text>
                <text x="28" y="94" fontSize="30">DEBOUNCE?</text>
                <text x="28" y="136" fontSize="30">DEBOUNCE?</text>
            </g>
            <g stroke="#C2410C" strokeWidth="4" strokeLinecap="round">
                <path d="M24 42L196 38" />
                <path d="M24 84L196 82" />
                <path d="M24 126L196 128" />
            </g>
            <text x="28" y="178" fontFamily="'Space Grotesk', sans-serif" fontSize="20" fontWeight="700" fill="#1E5C3A">
                PR pequeno!
            </text>
            <path d="M150 172q10 8 22 -4" fill="none" stroke="#1E5C3A" strokeWidth="3" strokeLinecap="round" />
            <g>
                <rect x="250" y="26" width="64" height="58" fill="#FFE68A" transform="rotate(-4 282 55)" />
                <rect x="326" y="34" width="64" height="58" fill="#F28E8E" transform="rotate(3 358 63)" />
                <rect x="268" y="108" width="64" height="58" fill="#7AD0E0" transform="rotate(2 300 137)" />
                <rect x="340" y="112" width="58" height="54" fill="#A5D67B" transform="rotate(-3 369 139)" />
                <g stroke="#16191F" strokeWidth="2" strokeLinecap="round" opacity="0.55">
                    <path d="M258 46h40M258 56h30M334 54h38M334 64h26M276 128h40M276 138h24M348 132h34M348 142h22" />
                </g>
            </g>
        </svg>
    );
}

/** O relógio de parede do quarto de 2015, com os ponteiros na hora da última mensagem. */
export function Relogio({ hora }: { hora: string | null }) {
    const [h, m] = (hora ?? '10:10').split(':').map(Number);
    const angM = m * 6;
    const angH = (h % 12) * 30 + m * 0.5;
    return (
        <svg className="c15-obj c15-relogio" viewBox="1050 120 140 140" aria-hidden="true">
            <circle cx="1120" cy="190" r="64" fill="#EFE9DA" />
            <circle cx="1120" cy="190" r="54" fill="#FFFFFF" />
            {Array.from({ length: 12 }, (_, i) => (
                <rect key={i} x="1118" y="142" width="4" height="10" fill="#101218" transform={`rotate(${i * 30} 1120 190)`} />
            ))}
            <g transform={`rotate(${angH} 1120 190)`}>
                <rect x="1117" y="160" width="6" height="32" fill="#101218" />
            </g>
            <g transform={`rotate(${angM} 1120 190)`}>
                <rect x="1118" y="146" width="4" height="46" fill="#C2410C" />
            </g>
            <circle cx="1120" cy="190" r="5" fill="#101218" />
        </svg>
    );
}

/** O pôster "hello, world" da parede. */
export function Poster() {
    return (
        <svg className="c15-obj c15-poster" viewBox="0 0 96 124" aria-hidden="true">
            <rect width="96" height="124" fill="#FFFFFF" />
            <rect x="0" y="0" width="96" height="6" fill="#FFD84A" />
            <text x="11" y="56" fontFamily="'IBM Plex Mono', monospace" fontSize="18" fontWeight="600" fill="#16191F">
                hello,
            </text>
            <text x="11" y="80" fontFamily="'IBM Plex Mono', monospace" fontSize="18" fontWeight="600" fill="#16191F">
                world
            </text>
        </svg>
    );
}

/** A planta do canto, com as folhas do quarto de 2015. */
export function Planta() {
    return (
        <svg className="c15-obj c15-planta" viewBox="96 440 150 170" aria-hidden="true">
            <path d="M170 560V452" stroke="#3E7D4A" strokeWidth="6" />
            <path d="M170 542Q144 510 106 523Q132 552 170 542z" fill="#62B26F" />
            <path d="M170 529Q196 497 234 510Q208 539 170 529z" fill="#4F9A5C" />
            <path d="M170 516Q144 484 106 496Q132 525 170 516z" fill="#62B26F" />
            <path d="M170 502Q196 470 234 483Q208 512 170 502z" fill="#4F9A5C" />
            <path d="M170 488Q144 456 106 469Q132 498 170 488z" fill="#62B26F" />
            <path d="M140 556h60l-8 52h-44z" fill="#C2410C" />
            <rect x="134" y="552" width="72" height="10" fill="#9A3412" rx="2" />
        </svg>
    );
}

/** A caneca com o "h" do símbolo, a mesma do quarto de 2015. */
export function Caneca() {
    return (
        <svg className="c15-obj c15-caneca" viewBox="940 600 110 84" aria-hidden="true">
            <path d="M1010 620q30 -4 30 20t-30 22" fill="none" stroke="#F2F0E8" strokeWidth="9" />
            <rect x="948" y="608" width="64" height="68" fill="#F2F0E8" rx="6" />
            <text x="966" y="654" fontFamily="'IBM Plex Mono', monospace" fontSize="36" fontWeight="700" fill="#101218">
                h
            </text>
        </svg>
    );
}

/** Ícones chapados das abas do navegador. */
export function IconeDaAba({ tipo }: { tipo: 'chat' | 'email' | 'quadro' | 'outra'; cor?: string }) {
    if (tipo === 'chat')
        return (
            <svg className="c15-aba-icone" viewBox="0 0 16 16" aria-hidden="true">
                <rect width="16" height="16" rx="3" fill="#1B1E25" />
                <text x="8" y="12.5" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="12" fontWeight="600" fill="#FFD84A">
                    #
                </text>
            </svg>
        );
    if (tipo === 'email')
        return (
            <svg className="c15-aba-icone" viewBox="0 0 16 16" aria-hidden="true">
                <rect width="16" height="16" rx="3" fill="#2F4A7D" />
                <path d="M3 5h10v7H3z" fill="#F7F7F5" />
                <path d="M3 5l5 4 5-4" fill="none" stroke="#2F4A7D" strokeWidth="1.4" />
            </svg>
        );
    if (tipo === 'quadro')
        return (
            <svg className="c15-aba-icone" viewBox="0 0 16 16" aria-hidden="true">
                <rect width="16" height="16" rx="3" fill="#1E5C3A" />
                <rect x="3" y="3" width="4" height="9" fill="#F7F7F5" />
                <rect x="9" y="3" width="4" height="6" fill="#F7F7F5" />
            </svg>
        );
    return (
        <svg className="c15-aba-icone" viewBox="0 0 16 16" aria-hidden="true">
            <rect width="16" height="16" rx="3" fill="#A9AEB7" />
        </svg>
    );
}
