import { useId } from 'react';

/** Uma tecla por posição: três fileiras de 14, como no `pc-1985.svg`. */
const TECLAS = [640, 651, 662].flatMap((y) => Array.from({ length: 14 }, (_, i) => ({ x: 465 + i * 25, y })));

/** O PC de 1985 pronto (sem as teclas, no esboço). */
function Pc({ completo }: { completo: boolean }) {
    return (
        <>
            <rect x="430" y="512" width="420" height="88" fill="#CDBF98" rx="4" />
            {completo && (
                <>
                    <rect x="660" y="530" width="170" height="14" fill="#4B4433" />
                    <rect x="660" y="558" width="170" height="14" fill="#4B4433" />
                    <rect x="452" y="560" width="22" height="12" fill="#5CFF8F" />
                    <rect x="560" y="494" width="160" height="18" fill="#A89B76" />
                </>
            )}
            <rect x="480" y="236" width="320" height="258" fill="#DCCFA8" rx="10" />
            <rect x="515" y="260" width="250" height="200" fill="#2B2A25" rx="12" />
            <rect x="455" y="632" width="370" height="46" fill="#CDBF98" rx="5" />
            {completo &&
                TECLAS.map((t) => <rect key={`${t.x}-${t.y}`} x={t.x} y={t.y} width="22" height="8" fill="#F0E7C8" rx="1" />)}
            <rect x="530" y="275" width="220" height="170" fill="#07130B" />
            {completo && (
                <>
                    <text x="542" y="301" fontFamily="monospace" fontSize="14" fill="#4FD977">
                        A&gt;EDLIN HELLO.ASM
                    </text>
                    {[
                        [313, 110],
                        [326, 130],
                        [339, 96],
                        [352, 140],
                        [365, 84],
                    ].map(([y, w]) => (
                        <rect key={y} x="560" y={y} width={w} height="5" fill="#3AA65B" />
                    ))}
                    <text x="542" y="397" fontFamily="monospace" fontSize="14" fill="#4FD977">
                        A&gt;HELLO
                    </text>
                    <text x="542" y="423" fontFamily="monospace" fontSize="15" fontWeight="700" fill="#D8FFE3">
                        TAREFAS 4/4 OK
                    </text>
                </>
            )}
        </>
    );
}

/** O dev de costas, como em `dev-1985.svg`. */
function Dev({ id, completo }: { id: string; completo: boolean }) {
    const corpo = 'M767 800Q765 596 851 568H959Q1045 596 1043 800z';
    return (
        <g>
            <path d="M801 606Q800 700 762 656" fill="none" stroke="#D9533B" strokeWidth="44" strokeLinecap="round" />
            <circle cx="758" cy="650" r="20" fill="#C98F6B" />
            <path d={corpo} fill="#D9533B" />
            {completo && (
                <>
                    <clipPath id={id}>
                        <path d={corpo} />
                    </clipPath>
                    <g clipPath={`url(#${id})`}>
                        {[612, 642, 672, 702].map((y) => (
                            <rect key={y} x="755" y={y} width="300" height="11" fill="#EFE3C2" />
                        ))}
                    </g>
                </>
            )}
            <rect x="883" y="515" width="44" height="62" fill="#C98F6B" rx="10" />
            <circle cx="855" cy="478" r="12" fill="#C98F6B" />
            <circle cx="955" cy="478" r="12" fill="#C98F6B" />
            <ellipse cx="905" cy="472" rx="50" ry="58" fill="#C98F6B" />
            <path d="M853 492Q845 404 905 402Q965 404 957 492Q935 520 905 516Q875 520 853 492z" fill="#4A2E1C" />
            <path d="M891 408Q901 384 921 390Q909 396 915 410z" fill="#4A2E1C" />
            <rect x="813" y="650" width="184" height="150" fill="#7A5230" rx="22" />
        </g>
    );
}

/**
 * A cena da introdução: o dev e o PC de 1985 metade prontos (à esquerda da linha pontilhada) e metade em esboço
 * (tracejado âmbar, à direita), com um lápis. É só enfeite: estático, sem animação.
 */
export default function CenaEsboco({ className }: { className?: string }) {
    const base = useId().replace(/:/g, '');
    const [esq, dir, corpo] = [`${base}-e`, `${base}-d`, `${base}-c`];
    return (
        <svg className={className} viewBox="0 0 460 330" role="img" aria-label="Um dev e um PC sendo desenhados: metade pronta, metade em esboço">
            <defs>
                <clipPath id={esq}>
                    <rect x="0" y="0" width="336" height="330" />
                </clipPath>
                <clipPath id={dir}>
                    <rect x="336" y="0" width="124" height="330" />
                </clipPath>
            </defs>
            <g clipPath={`url(#${esq})`}>
                <rect x="20" y="296" width="420" height="34" fill="#6B4A32" />
                <rect x="20" y="296" width="420" height="8" fill="#8A6244" />
                <g transform="translate(170 8) scale(.6) translate(-420 -220)">
                    <Pc completo />
                </g>
                <g transform="translate(222 178) scale(.5) translate(-740 -380)">
                    <Dev id={corpo} completo />
                </g>
            </g>
            <g clipPath={`url(#${dir})`} className="intro-esboco">
                <rect x="20" y="296" width="420" height="34" />
                <g transform="translate(170 8) scale(.6) translate(-420 -220)">
                    <Pc completo={false} />
                </g>
                <g transform="translate(222 178) scale(.5) translate(-740 -380)">
                    <Dev id={`${corpo}-x`} completo={false} />
                </g>
            </g>
            <path d="M336 4V326" stroke="#FFB23E" strokeWidth="3" strokeDasharray="3 9" strokeLinecap="round" />
            <g transform="translate(372 98) rotate(-38)">
                <rect x="0" y="-7" width="74" height="14" rx="2" fill="#FFB23E" stroke="#101218" strokeWidth="3" />
                <path d="M0 -7L-20 0L0 7z" fill="#F2F0E8" stroke="#101218" strokeWidth="3" strokeLinejoin="round" />
                <path d="M-20 0L-14 -2.6V2.6z" fill="#101218" />
                <rect x="62" y="-7" width="12" height="14" fill="#D9533B" stroke="#101218" strokeWidth="3" />
            </g>
            <g stroke="#FFB23E" strokeWidth="3" strokeLinecap="round">
                <path d="M16 20h14M23 13v14" />
                <path d="M430 60h14M437 53v14" />
                <path d="M26 270h12M32 264v12" />
            </g>
        </svg>
    );
}
