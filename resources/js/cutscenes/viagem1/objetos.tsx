const MONO = "'IBM Plex Mono', monospace";

/** A folha do caderno da Dalva: "existe" na frente e "versão 2, anotada" no verso, visto pela transparência. */
export function FolhaDaDalva() {
    return (
        <svg width={520} height={390} viewBox="0 0 400 300" role="img" aria-label="Folha do caderno da professora: existe de um lado, versão 2, anotada do outro">
            <rect width="400" height="300" rx="4" fill="#FBF7EA" />
            {Array.from({ length: 11 }, (_, i) => (
                <rect key={i} x="20" y={46 + i * 22} width="360" height="1.5" fill="#A9BEDD" />
            ))}
            <rect x="52" width="2.5" height="300" fill="#E08A7A" />
            <text x="200" y="92" textAnchor="middle" fontFamily={MONO} fontSize="22" fill="#2F4A7D" opacity={0.28} transform="scale(-1 1) translate(-400 0)">
                versão 2, anotada
            </text>
            <text x="210" y="170" textAnchor="middle" fontFamily={MONO} fontSize="56" fontWeight="700" fill="#2F4A7D" transform="rotate(-4 210 160)">
                existe
            </text>
            <text x="300" y="250" fontFamily={MONO} fontSize="16" fill="#2F4A7D">
                D.Q. 12/85
            </text>
        </svg>
    );
}

/** A página do K&R de 1978 com o hello, world. */
export function PaginaDoKR() {
    return (
        <svg width={520} height={390} viewBox="0 0 400 300" role="img" aria-label="Página de livro de 1978 com o programa hello, world em C">
            <rect width="400" height="300" fill="#EFE3C2" />
            <rect x="0" width="10" height="300" fill="#D9CFAE" />
            <text x="40" y="44" fontFamily="'Times New Roman', serif" fontSize="18" fill="#4B3626">
                Capítulo 1
            </text>
            <rect x="40" y="62" width="300" height="3" fill="#B9B39A" />
            <rect x="40" y="74" width="260" height="3" fill="#B9B39A" />
            <g fontFamily={MONO} fontSize="18" fill="#101218">
                <text x="70" y="128">main()</text>
                <text x="70" y="156">{'{'}</text>
                <text x="92" y="184">printf("hello, world\n");</text>
                <text x="70" y="212">{'}'}</text>
            </g>
            <rect x="40" y="244" width="290" height="3" fill="#B9B39A" />
            <rect x="40" y="256" width="220" height="3" fill="#B9B39A" />
            <text x="360" y="284" fontFamily="'Times New Roman', serif" fontSize="16" fill="#4B3626">
                6
            </text>
        </svg>
    );
}
