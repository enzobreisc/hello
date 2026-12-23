/**
 * Objetos do quarto de 2000, desenhados a partir de design/svg/quarto-2000.svg, pc-2000.svg e leds-modem-2000.svg
 * (mesmas cores e proporções). São decorativos: o que importa está em texto fora deles.
 */

/** A janela do quarto: madrugada em São Paulo, prédios com luz acesa e a antena. */
export function JanelaDaRua() {
    const janelas = (x: number, y0: number, n: number) =>
        Array.from({ length: n }, (_, i) => (
            <rect
                key={`${x}-${i}`}
                x={x}
                y={y0 + i * 18}
                width="5"
                height="6"
                fill="#FFE3A0"
            />
        ));
    return (
        <svg
            className="c00-obj c00-janela-rua"
            viewBox="44 106 220 250"
            aria-hidden="true"
        >
            <rect x="56" y="110" width="196" height="236" fill="#EFE9DA" />
            <rect
                x="68"
                y="122"
                width="172"
                height="212"
                fill="rgb(12,18,48)"
            />
            {[
                [84, 140],
                [110, 158],
                [140, 134],
                [172, 150],
                [196, 136],
                [222, 158],
                [98, 186],
                [214, 190],
            ].map(([x, y]) => (
                <circle key={`${x}${y}`} cx={x} cy={y} r="2" fill="#FFFFFF" />
            ))}
            <rect x="176" y="206" width="30" height="128" fill="#4C5276" />
            {janelas(182, 216, 7)}
            <rect x="118" y="232" width="30" height="102" fill="#444A6A" />
            {janelas(134, 242, 5)}
            <rect x="208" y="250" width="28" height="84" fill="#444A6A" />
            {janelas(224, 260, 4)}
            <rect x="72" y="268" width="40" height="66" fill="#3A3F5C" />
            <path d="M66 268L92 246L118 268z" fill="#5E3B32" />
            <rect x="84" y="284" width="14" height="14" fill="#FFD98A" />
            <path
                d="M191 206V170M182 184H200M185 176H197"
                stroke="#C4C8DC"
                strokeWidth="3"
            />
            <circle cx="150" cy="306" r="16" fill="#2F5A40" />
            <rect x="147" y="314" width="6" height="20" fill="#5E3B32" />
            <rect x="151" y="122" width="6" height="212" fill="#EFE9DA" />
            <rect x="68" y="224" width="172" height="6" fill="#EFE9DA" />
            <rect x="48" y="340" width="212" height="12" fill="#EFE9DA" />
        </svg>
    );
}

/** O relógio de parede. Os ponteiros mostram a hora da última mensagem (ou 23:40, a hora de ligar o modem). */
export function Relogio({ h, min }: { h: number; min: number }) {
    const graus = { hora: ((h % 12) + min / 60) * 30, minuto: min * 6 };
    return (
        <svg
            className="c00-obj c00-relogio"
            viewBox="1052 122 136 136"
            aria-hidden="true"
        >
            <circle cx="1120" cy="190" r="64" fill="#EFE9DA" />
            <circle cx="1120" cy="190" r="54" fill="#FFFFFF" />
            {Array.from({ length: 12 }, (_, i) => (
                <rect
                    key={i}
                    x="1118"
                    y="142"
                    width="4"
                    height="10"
                    fill="#101218"
                    transform={`rotate(${i * 30} 1120 190)`}
                />
            ))}
            <g transform={`rotate(${graus.hora} 1120 190)`}>
                <rect x="1117" y="160" width="6" height="32" fill="#101218" />
            </g>
            <g transform={`rotate(${graus.minuto} 1120 190)`}>
                <rect x="1118" y="146" width="4" height="46" fill="#C2410C" />
            </g>
            <circle cx="1120" cy="190" r="5" fill="#101218" />
        </svg>
    );
}

/** O gabinete torre bege, com a luz de força e a do disco, que pisca quando algo chega. */
export function Gabinete({ trabalhando }: { trabalhando: boolean }) {
    return (
        <svg
            className="c00-obj c00-gabinete"
            viewBox="232 362 124 240"
            aria-hidden="true"
            data-trabalhando={trabalhando || undefined}
        >
            <rect
                x="236"
                y="366"
                width="116"
                height="234"
                fill="#DDDDD6"
                rx="6"
            />
            <rect x="250" y="380" width="88" height="14" fill="#A3A39B" />
            <rect x="250" y="400" width="88" height="14" fill="#A3A39B" />
            <rect x="254" y="420" width="30" height="5" fill="#8A8A82" />
            <circle cx="294" cy="446" r="11" fill="#8A8A82" />
            <rect x="312" y="440" width="10" height="5" fill="#5CFF8F" />
            <rect
                className="c00-led-disco"
                x="312"
                y="450"
                width="10"
                height="5"
                fill="#FFB23E"
            />
            <rect x="262" y="545" width="64" height="5" fill="#A3A39B" />
            <rect x="262" y="558" width="64" height="5" fill="#A3A39B" />
            <rect x="262" y="571" width="64" height="5" fill="#A3A39B" />
        </svg>
    );
}

/**
 * O modem externo de 56 mil, ligado na linha do telefone. As luzes são as do leds-modem-2000.svg: vermelha
 * (fora do gancho) e verdes (portadora, recebendo, enviando). RD e SD piscam enquanto a mensagem desce.
 */
export function Modem({ recebendo }: { recebendo: boolean }) {
    return (
        <svg
            className="c00-obj c00-modem"
            viewBox="0 0 220 74"
            aria-hidden="true"
            data-recebendo={recebendo || undefined}
        >
            <path
                d="M206 50 C 214 60, 212 70, 200 72 H 0"
                fill="none"
                stroke="#26282B"
                strokeWidth="3"
            />
            <rect x="8" y="16" width="190" height="42" fill="#26282B" rx="4" />
            <rect x="14" y="10" width="178" height="10" fill="#3A3D42" rx="3" />
            <rect x="24" y="44" width="70" height="4" fill="#3A3D42" />
            {[
                ["AA", "#5CFF8F", ""],
                ["CD", "#5CFF8F", ""],
                ["RD", "#5CFF8F", "c00-led-rd"],
                ["SD", "#5CFF8F", "c00-led-sd"],
                ["OH", "#FF6B57", ""],
            ].map(([rotulo, cor, classe], i) => (
                <g key={rotulo}>
                    <rect
                        className={classe || undefined}
                        x={104 + i * 18}
                        y="28"
                        width="9"
                        height="6"
                        fill={cor}
                    />
                    <text
                        x={108.5 + i * 18}
                        y="48"
                        fontFamily="Verdana, Arial, sans-serif"
                        fontSize="7"
                        fill="#A3A39B"
                        textAnchor="middle"
                    >
                        {rotulo}
                    </text>
                </g>
            ))}
            <text
                x="24"
                y="36"
                fontFamily="Verdana, Arial, sans-serif"
                fontSize="10"
                fontWeight="700"
                fill="#D9D9D2"
            >
                56K
            </text>
        </svg>
    );
}

/** O telefone fixo bege: a mesma linha do modem. Depois da meia-noite, o pulso é um só. */
export function Telefone() {
    return (
        <svg
            className="c00-obj c00-telefone"
            viewBox="1166 552 96 52"
            aria-hidden="true"
        >
            <rect
                x="1190"
                y="566"
                width="60"
                height="36"
                fill="#D9D2BC"
                rx="6"
            />
            <rect
                x="1182"
                y="556"
                width="76"
                height="14"
                fill="#C4BCA2"
                rx="7"
            />
            {[0, 1, 2].map((l) =>
                [0, 1, 2].map((c) => (
                    <rect
                        key={`${l}${c}`}
                        x={1204 + c * 12}
                        y={574 + l * 8}
                        width="8"
                        height="5"
                        fill="#A89F84"
                    />
                )),
            )}
            <path
                d="M1190 590Q1176 606 1170 590"
                fill="none"
                stroke="#26282B"
                strokeWidth="3"
            />
        </svg>
    );
}

/** A caixa de pizza da madrugada, com a mancha de óleo e o canto que alguém já abriu. */
export function CaixaDePizza() {
    return (
        <svg
            className="c00-obj c00-pizza"
            viewBox="0 0 180 60"
            aria-hidden="true"
        >
            <rect x="6" y="30" width="168" height="26" fill="#C9A878" />
            <path d="M6 30L22 12H158L174 30z" fill="#D9BC8C" />
            <path d="M22 12H158L162 6H26z" fill="#E6CFA4" />
            <rect x="60" y="38" width="60" height="9" fill="#8C1D1D" />
            <rect x="66" y="40.5" width="48" height="4" fill="#E6CFA4" />
            <ellipse cx="136" cy="21" rx="12" ry="5" fill="#B8935E" />
            <rect x="6" y="54" width="168" height="2" fill="#96724A" />
        </svg>
    );
}

/** Pilha de CDs gravados: os backups do mês, em três cores. */
export function PilhaDeCds() {
    return (
        <svg
            className="c00-obj c00-cds"
            viewBox="1076 550 88 30"
            aria-hidden="true"
        >
            <rect x="1080" y="570" width="80" height="6" fill="#3D5A80" />
            <rect x="1080" y="562" width="80" height="6" fill="#D9D9D2" />
            <rect x="1080" y="554" width="80" height="6" fill="#7A2E5D" />
        </svg>
    );
}

/** A caneca com o h, a mesma de todas as épocas. */
export function Caneca() {
    return (
        <svg
            className="c00-obj c00-caneca"
            viewBox="944 604 104 76"
            aria-hidden="true"
        >
            <path
                d="M1010 620q30 -4 30 20t-30 22"
                fill="none"
                stroke="#F2F0E8"
                strokeWidth="9"
            />
            <rect
                x="948"
                y="608"
                width="64"
                height="68"
                fill="#F2F0E8"
                rx="6"
            />
            <text
                x="966"
                y="654"
                fontFamily="IBM Plex Mono, monospace"
                fontSize="36"
                fontWeight="700"
                fill="#101218"
            >
                h
            </text>
        </svg>
    );
}

/** A planta que sobreviveu a cinco meses de agência. */
export function Planta() {
    return (
        <svg
            className="c00-obj c00-planta"
            viewBox="108 440 124 170"
            aria-hidden="true"
        >
            <path d="M170 560V478" stroke="#3E7D4A" strokeWidth="6" />
            <path
                d="M170 542Q148 514 114 526Q136 551 170 542z"
                fill="#62B26F"
            />
            <path
                d="M170 529Q192 501 226 512Q204 537 170 529z"
                fill="#4F9A5C"
            />
            <path
                d="M170 515Q148 487 114 498Q136 523 170 515z"
                fill="#62B26F"
            />
            <path
                d="M170 501Q192 473 226 485Q204 510 170 501z"
                fill="#4F9A5C"
            />
            <path
                d="M170 488Q148 460 114 471Q136 496 170 488z"
                fill="#62B26F"
            />
            <path
                d="M170 474Q192 446 226 457Q204 482 170 474z"
                fill="#4F9A5C"
            />
            <path d="M142 556H198L190 606H150z" fill="#B65A3A" />
        </svg>
    );
}

/* ---------- ícones das janelas: 16 × 16, pixel duro, como os de 2000 ---------- */

/** O símbolo do hello (design/svg/hello-simbolo.svg) para o botão Início. */
export function Simbolo() {
    return (
        <svg className="c00-simbolo" viewBox="0 0 100 100" aria-hidden="true">
            <path d="M14 6H62L86 30V94H14z" fill="#F2F0E8" />
            {[
                "#5CFF8F",
                "#C9C6BC",
                "#4F74E8",
                "#FF8A4C",
                "#FFD84A",
                "#B79CFF",
            ].map((c, i) => (
                <rect
                    key={c}
                    x={14 + i * 12}
                    y="72"
                    width="12.2"
                    height="22"
                    fill={c}
                />
            ))}
            <path d="M62 6V30H86z" fill="#A9A79F" />
            <path
                d="M30 20H40V38Q44 33 50 33Q62 33 62 46V64H52V48Q52 42 47 42Q40 42 40 50V64H30z"
                fill="#101218"
            />
        </svg>
    );
}

export function IconeDaJanela({
    janela,
    aberto = false,
}: {
    janela: "email" | "psiu" | "irc" | "enviada";
    aberto?: boolean;
}) {
    return (
        <svg
            className="c00-icone"
            viewBox="0 0 16 16"
            aria-hidden="true"
            shapeRendering="crispEdges"
        >
            {janela === "email" || janela === "enviada" ? (
                aberto ? (
                    <>
                        <path
                            d="M1 7L8 2L15 7V14H1z"
                            fill="#FFFFFF"
                            stroke="#101218"
                        />
                        <path d="M1 7L8 11L15 7" fill="none" stroke="#101218" />
                    </>
                ) : (
                    <>
                        <rect
                            x="1"
                            y="3"
                            width="14"
                            height="10"
                            fill={janela === "enviada" ? "#D2D2CB" : "#FFE08A"}
                            stroke="#101218"
                        />
                        <path d="M1 3L8 9L15 3" fill="none" stroke="#101218" />
                        {janela === "enviada" && (
                            <path
                                d="M10 12H15M13 10L15 12L13 14"
                                fill="none"
                                stroke="#1E5C3A"
                            />
                        )}
                    </>
                )
            ) : janela === "psiu" ? (
                <>
                    <path
                        d="M2 2H14V10H7L4 13V10H2z"
                        fill="#FFE08A"
                        stroke="#101218"
                    />
                    <rect x="7" y="4" width="2" height="3" fill="#7A2E5D" />
                    <rect x="7" y="8" width="2" height="1" fill="#7A2E5D" />
                </>
            ) : (
                <>
                    <rect
                        x="1"
                        y="1"
                        width="14"
                        height="14"
                        fill="#FFFFFF"
                        stroke="#101218"
                    />
                    <path
                        d="M6 3V13M10 3V13M3 6H13M3 10H13"
                        stroke="#2C7A7B"
                        strokeWidth="1.5"
                    />
                </>
            )}
        </svg>
    );
}

export function Clipe() {
    return (
        <svg
            className="c00-icone c00-clipe"
            viewBox="0 0 16 16"
            aria-hidden="true"
            shapeRendering="crispEdges"
        >
            <path
                d="M10 4V11Q10 14 7.5 14Q5 14 5 11V3Q5 1 7 1Q9 1 9 3V10Q9 11.5 7.5 11.5Q6.5 11.5 6.5 10V4"
                fill="none"
                stroke="#101218"
                strokeWidth="1.2"
            />
        </svg>
    );
}

/** Ícone de arquivo anexado: a folha com a dobra, como o símbolo do jogo. */
export function Arquivo() {
    return (
        <svg
            className="c00-icone c00-icone-arquivo"
            viewBox="0 0 32 32"
            aria-hidden="true"
            shapeRendering="crispEdges"
        >
            <path d="M6 2H20L27 9V30H6z" fill="#FFFFFF" stroke="#101218" />
            <path d="M20 2V9H27" fill="#D2D2CB" stroke="#101218" />
            <rect x="9" y="14" width="14" height="2" fill="#7A2E5D" />
            <rect x="9" y="18" width="11" height="2" fill="#101218" />
            <rect x="9" y="22" width="13" height="2" fill="#101218" />
        </svg>
    );
}
