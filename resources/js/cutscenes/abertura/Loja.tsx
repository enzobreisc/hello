import Figura from '../comum/Figura';
import Tela from '../comum/Tela';
import { Caderno, PC1985, Radio } from '../comum/objetos';
import { semente } from '../comum/tempo';

export interface LojaProps {
    falante: string | null;
    dalvaEntrou: boolean;
    dalvaNoBalcao: boolean;
    sinoKey: string | null;
    radioTocando: boolean;
    cadernoFechado: boolean;
    acesa: boolean;
    /** Na conversa em cena, Tadeu e Dalva são retratos do palco: a loja não desenha as figuras. */
    semPessoas?: boolean;
}

const componentes = (() => {
    const r = semente(3);
    const faixas = ['#D9533B', '#101218', '#FFB23E', '#3E7D4A', '#2F4A7D', '#7D2F3A'];
    return Array.from({ length: 46 }, () => ({
        x: 40 + r() * 1200,
        y: 600 + r() * 170,
        tipo: r() < 0.6 ? 'r' : 'c',
        a: (r() - 0.5) * 70,
        f: [faixas[Math.floor(r() * 6)]!, faixas[Math.floor(r() * 6)]!, faixas[Math.floor(r() * 6)]!],
    }));
})();

const ROTULOS = ['10K', '220Ω', '1K', '4K7', '100µF', '47nF', 'LED', '555', '7805', 'BC548', '2N3055', '1N4007'];

/** Loja de componentes no centro de São Paulo, fim de 1984 (saída da abertura). */
export default function Loja({ falante, dalvaEntrou, dalvaNoBalcao, sinoKey, radioTocando, cadernoFechado, acesa, semPessoas = false }: LojaProps) {
    return (
        <g>
            {/* parede dos fundos e gaveteiros com etiqueta à mão */}
            <rect width="1280" height="800" fill="#2B2A25" />
            <rect x="0" y="0" width="1280" height="70" fill="#1C1F28" />
            {/* as prateleiras são arte: a etiqueta de cada caixa não é texto para o leitor de tela */}
            <g aria-hidden="true">
            {Array.from({ length: 6 }, (_, c) =>
                Array.from({ length: 5 }, (_, l) => {
                    const x = 250 + c * 74;
                    const y = 120 + l * 58;
                    const rot = ROTULOS[(c * 5 + l) % ROTULOS.length];
                    return (
                        <g key={`${c}-${l}`}>
                            <rect x={x} y={y} width="68" height="52" fill="#7D6140" />
                            <rect x={x + 4} y={y + 4} width="60" height="44" fill="#A7865E" />
                            <rect x={x + 10} y={y + 10} width="48" height="18" fill="#F5F0E0" />
                            <text x={x + 34} y={y + 24} textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="13" fontWeight="700" fill="#22334F">
                                {rot}
                            </text>
                            <rect x={x + 26} y={y + 34} width="16" height="6" rx="3" fill="#4B3626" />
                        </g>
                    );
                }),
            )}
            </g>

            {/* luminária fluorescente */}
            <rect x="420" y="70" width="360" height="12" fill="#B5AE97" />
            <rect className="hp-crt" x="430" y="82" width="340" height="8" fill="#F5F0E0" opacity={acesa ? 1 : 0.3} />

            {/* neon da vitrine */}
            <g className="hp-crt" style={{ animationDuration: '2.3s' }}>
                <text x="960" y="62" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="34" fontWeight="600" fill="none" stroke="#FFB23E" strokeWidth="3" letterSpacing="4">
                    COMPONENTES
                </text>
                <text x="960" y="62" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="34" fontWeight="600" fill="#FFB23E" opacity="0.25" letterSpacing="4">
                    COMPONENTES
                </text>
            </g>

            {/* vitrine com o XT nacional */}
            <rect x="770" y="100" width="480" height="440" fill="#1C1F28" />
            <rect x="770" y="100" width="480" height="440" fill="#FFB23E" opacity="0.06" />
            <rect x="790" y="470" width="440" height="12" fill="#7D6140" />
            <PC1985
                x={800}
                y={110}
                escala={0.98}
                tela={<Tela id="loja" x={97} y={36} w={226} h={176} fundo="#07130B" cor="#4FD977" linhas={['XT NACIONAL', '256K', 'A>']} tamanho={28} />}
            />
            {/* etiqueta de preço pendurada */}
            <g transform="translate(1140 330) rotate(8)">
                <path d="M0 -40V0" stroke="#F5F0E0" strokeWidth="2" />
                <rect x="-46" y="0" width="92" height="44" rx="4" fill="#F5F0E0" />
                <text x="0" y="28" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="16" fontWeight="700" fill="#8C1D1D">
                    CONSULTE
                </text>
            </g>
            {/* vidro: reflexo e a marca do nariz */}
            <g aria-hidden="true">
                <rect x="770" y="100" width="480" height="440" fill="#A9BEDD" opacity="0.1" />
                <path d="M800 100L860 100L760 540L700 540z" fill="#F2F0E8" opacity="0.08" transform="translate(70 0)" />
                <path d="M930 100L960 100L860 540L830 540z" fill="#F2F0E8" opacity="0.06" transform="translate(70 0)" />
                <ellipse cx="930" cy="300" rx="34" ry="22" fill="#F2F0E8" opacity="0.2" />
                <ellipse cx="930" cy="300" rx="18" ry="10" fill="#F2F0E8" opacity="0.2" />
                <rect x="764" y="94" width="492" height="8" fill="#8B8470" />
                <rect x="764" y="538" width="492" height="8" fill="#8B8470" />
            </g>

            {/* porta com o sininho */}
            <rect x="0" y="80" width="190" height="480" fill="#4B3626" />
            <rect x="16" y="96" width="158" height="250" fill="#444A6A" />
            <rect x="16" y="96" width="158" height="250" fill="#A9BEDD" opacity="0.12" />
            <circle cx="160" cy="380" r="8" fill="#B5AE97" />
            <g key={sinoKey ?? 'parado'} style={{ transformBox: 'view-box', transformOrigin: '176px 70px', animation: sinoKey ? 'hp-sino 1.4s ease-out' : undefined }}>
                <path d="M176 70V96" stroke="#B5AE97" strokeWidth="2" />
                <path d="M164 116Q164 96 176 96Q188 96 188 116z" fill="#FFB23E" />
                <circle cx="176" cy="118" r="3" fill="#FFB23E" />
            </g>
            <style>{'@keyframes hp-sino{0%{transform:rotate(0)}15%{transform:rotate(22deg)}35%{transform:rotate(-16deg)}55%{transform:rotate(10deg)}75%{transform:rotate(-5deg)}100%{transform:rotate(0)}}'}</style>

            {/* personagens atrás do balcão */}
            {semPessoas ? null : (
            <>
            <Figura id="tadeu" x={520} y={640} escala={0.95} roupa="#F5F0E0" pele="#C98F6B" cabelo="careca" corCabelo="#4A2E1C" frente bigode falando={falante === 'tadeu'}>
                <rect x="-80" y="-170" width="160" height="12" fill="#2F4A7D" />
                <path d="M-40 -232L0 -190L40 -232" fill="none" stroke="#B5AE97" strokeWidth="6" />
            </Figura>
            {dalvaEntrou && (
                <g className="hp-entra" style={{ transform: `translateX(${dalvaNoBalcao ? 70 : 0}px)`, transition: 'transform 1.6s cubic-bezier(.42,0,.58,1)' }}>
                    <Figura id="dalva" x={170} y={660} escala={0.92} roupa="#2F4A7D" pele="#E0B48F" cabelo="coque" corCabelo="#C9C6BC" frente oculos falando={falante === 'dalva'}>
                        <rect x="60" y="-150" width="58" height="76" rx="3" fill="#FBF7EA" transform="rotate(-8)" />
                        <rect x="66" y="-150" width="4" height="76" fill="#8A5A34" transform="rotate(-8)" />
                    </Figura>
                </g>
            )}
            </>
            )}

            {/* balcão de vidro com componentes dentro */}
            <rect x="0" y="560" width="1280" height="240" fill="#1C1F28" />
            <rect x="0" y="560" width="1280" height="240" fill="#A9BEDD" opacity="0.14" />
            {componentes.map((c, i) =>
                c.tipo === 'r' ? (
                    <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.a})`}>
                        <rect x="-26" y="-1" width="52" height="2" fill="#B5AE97" />
                        <rect x="-12" y="-5" width="24" height="10" rx="4" fill="#DCCFA8" />
                        {c.f.map((f, k) => (
                            <rect key={k} x={-7 + k * 5} y="-5" width="2.5" height="10" fill={f} />
                        ))}
                    </g>
                ) : (
                    <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.a})`}>
                        <rect x="-7" y="-12" width="14" height="22" rx="3" fill="#2F4A7D" />
                        <rect x="-7" y="-12" width="14" height="4" fill="#A9BEDD" />
                    </g>
                ),
            )}
            <rect x="0" y="556" width="1280" height="10" fill="#C4C8DC" opacity="0.6" />
            <path d="M200 566L260 566L180 800L120 800z" fill="#F2F0E8" opacity="0.05" />
            <path d="M900 566L930 566L850 800L820 800z" fill="#F2F0E8" opacity="0.05" />

            {/* em cima do balcão: rádio de pilha e o caderno do jogador */}
            <Radio x={40} y={474} tocando={radioTocando} />
            <g transform="translate(1000 530) rotate(-4)">
                {cadernoFechado ? (
                    <g>
                        <rect width="160" height="110" rx="4" fill="#2F4A7D" />
                        {Array.from({ length: 6 }, (_, i) => (
                            <circle key={i} cx="8" cy={10 + i * 18} r="3" fill="#B5AE97" />
                        ))}
                        <rect x="40" y="30" width="90" height="26" fill="#FBF7EA" />
                        <text x="85" y="48" textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize="13" fontWeight="700" fill="#2F4A7D">
                            ASM
                        </text>
                    </g>
                ) : (
                    <Caderno x={0} y={0} w={240} h={150} linhas={['MOV  AX, 7   ; AX=7', 'ADD  AX, 5   ; AX=12', '; quanto dá?', '', 'hello, world']} />
                )}
            </g>
        </g>
    );
}
