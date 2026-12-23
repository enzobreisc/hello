/**
 * Desenhos da mesa de 2026, redesenhados a partir de design/svg/quarto-2026.svg e pc-2026.svg
 * (mesmas cores: parede #2B2740, tampo #4A4360, planta #62B26F/#4F9A5C, vaso #B65A3A, barra de luz #FFE3B0).
 * Todos decorativos (aria-hidden), sem script e sem fonte externa.
 */

export type ChaveDeReacao = 'olhos' | 'certo' | 'fogo' | 'cafe';

export const NOMES_DE_REACAO: Record<ChaveDeReacao, string> = {
    olhos: 'vendo',
    certo: 'certo',
    fogo: 'urgente',
    cafe: 'café',
};

export function ehChaveDeReacao(x: string): x is ChaveDeReacao {
    return x in NOMES_DE_REACAO;
}

/** Desenhos de reação próprios do Mutirão (traço de 1,75 px, 16 × 16), em vez de emoji do sistema. */
export function DesenhoDeReacao({ chave }: { chave: ChaveDeReacao }) {
    const comum = { width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': true as const, fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
    switch (chave) {
        case 'olhos':
            return (
                <svg {...comum}>
                    <ellipse cx="4.6" cy="8" rx="3" ry="4" />
                    <ellipse cx="11.4" cy="8" rx="3" ry="4" />
                    <circle cx="5.6" cy="8.6" r="1" fill="currentColor" stroke="none" />
                    <circle cx="12.4" cy="8.6" r="1" fill="currentColor" stroke="none" />
                </svg>
            );
        case 'certo':
            return (
                <svg {...comum}>
                    <path d="M2.5 8.5l3.6 3.5L13.5 4" />
                </svg>
            );
        case 'fogo':
            return (
                <svg {...comum}>
                    <path d="M8 14.5c-3 0-5-2-5-4.6C3 7 5.6 5.6 6.2 1.6c2 1.4 2.5 3.4 2.2 5 .9-.4 1.6-1.3 1.8-2.4 1.7 1.4 2.8 3.4 2.8 5.6 0 2.7-2 4.7-5 4.7z" />
                </svg>
            );
        case 'cafe':
            return (
                <svg {...comum}>
                    <path d="M2.5 6.5h8.5v4a3.5 3.5 0 0 1-3.5 3.5H6A3.5 3.5 0 0 1 2.5 10.5z" />
                    <path d="M11 7.5h1a2 2 0 0 1 0 4h-1" />
                    <path d="M5.5 1.8c-.6.8.6 1.4 0 2.4M8.3 1.8c-.6.8.6 1.4 0 2.4" />
                </svg>
            );
    }
}

/** A janela do quarto: Belo Horizonte no fim da tarde de sexta, céu roxo e janelas acesas. */
export function Janela() {
    const predios: Array<[number, number, number, number, string]> = [
        [18, 150, 40, 120, '#444A6A'],
        [56, 96, 46, 174, '#646C98'],
        [100, 128, 52, 142, '#444A6A'],
        [150, 70, 42, 200, '#646C98'],
        [190, 118, 54, 152, '#444A6A'],
        [242, 86, 40, 184, '#646C98'],
    ];
    return (
        <svg className="c26-janela" viewBox="0 0 300 300" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
            <rect x="0" y="0" width="300" height="300" fill="#EFE3C2" />
            <rect x="14" y="14" width="272" height="262" fill="#704E96" />
            <rect x="14" y="170" width="272" height="106" fill="#646C98" opacity="0.35" />
            <circle cx="232" cy="64" r="22" fill="#FFD98A" opacity="0.9" />
            {predios.map(([x, y, w, h, c], i) => (
                <g key={i}>
                    <rect x={x} y={y} width={w} height={h} fill={c} />
                    {Array.from({ length: Math.floor(h / 26) }).map((_, j) =>
                        [0, 1].map((k) => ((i + j + k) % 3 === 0 ? null : <rect key={`${j}-${k}`} x={x + 9 + k * (w / 2 - 4)} y={y + 12 + j * 26} width="7" height="9" fill="#FFE3A0" />)),
                    )}
                </g>
            ))}
            <rect x="146" y="14" width="8" height="262" fill="#EFE3C2" />
            <rect x="14" y="144" width="272" height="8" fill="#EFE3C2" />
            <rect x="-6" y="276" width="312" height="16" fill="#EFE9DA" />
        </svg>
    );
}

export function Planta() {
    const folhas = [0, 1, 2, 3, 4];
    return (
        <svg className="c26-planta" viewBox="0 0 160 230" aria-hidden="true">
            <path d="M80 190V40" stroke="#3E7D4A" strokeWidth="6" />
            {folhas.map((i) => (
                <g key={i}>
                    <path d={`M80 ${178 - i * 30}Q46 ${140 - i * 30} 8 ${154 - i * 30}Q40 ${190 - i * 30} 80 ${178 - i * 30}z`} fill="#62B26F" />
                    <path d={`M80 ${166 - i * 30}Q114 ${128 - i * 30} 152 ${142 - i * 30}Q120 ${178 - i * 30} 80 ${166 - i * 30}z`} fill="#4F9A5C" />
                </g>
            ))}
            <path d="M50 184H110L102 230H58z" fill="#B65A3A" />
        </svg>
    );
}

/** Caneca com o h do hello, café ainda quente. */
export function Caneca({ fumaca }: { fumaca: boolean }) {
    return (
        <svg className="c26-caneca" viewBox="0 0 80 84" aria-hidden="true">
            {fumaca && (
                <g className="c26-fumaca" stroke="#EFE9DA" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.55">
                    <path d="M22 18c-5-6 5-9 0-16" />
                    <path d="M36 18c-5-6 5-9 0-16" />
                </g>
            )}
            <rect x="6" y="26" width="52" height="56" rx="6" fill="#F2F0E8" />
            <path d="M58 38h6a11 11 0 0 1 0 22h-6" stroke="#F2F0E8" strokeWidth="7" fill="none" />
            <text x="32" y="64" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontWeight="600" fontSize="28" fill="#101218">
                h
            </text>
        </svg>
    );
}

export function Fones() {
    return (
        <svg className="c26-fones" viewBox="0 0 120 70" aria-hidden="true">
            <path d="M14 56C14 22 34 8 60 8s46 14 46 48" stroke="#3B3F4E" strokeWidth="8" fill="none" strokeLinecap="round" />
            <rect x="2" y="40" width="26" height="30" rx="9" fill="#2A2D39" />
            <rect x="92" y="40" width="26" height="30" rx="9" fill="#2A2D39" />
            <rect x="8" y="46" width="14" height="18" rx="5" fill="#B79CFF" opacity="0.8" />
            <rect x="98" y="46" width="14" height="18" rx="5" fill="#B79CFF" opacity="0.8" />
        </svg>
    );
}

export function Teclado() {
    return (
        <svg className="c26-teclado" viewBox="0 0 340 46" aria-hidden="true" preserveAspectRatio="none">
            <rect x="0" y="0" width="340" height="46" rx="5" fill="#2A2D39" />
            {[0, 1, 2].map((l) =>
                Array.from({ length: 14 }).map((_, c) => <rect key={`${l}-${c}`} x={10 + c * 22.9} y={8 + l * 11} width="19.8" height="8" rx="1" fill="#4B5063" />),
            )}
        </svg>
    );
}

/** Onda do áudio no celular. Alturas fixas (não é um tocador: o áudio chega transcrito). */
export function OndaDoAudio() {
    const alturas = [6, 10, 16, 9, 18, 22, 12, 7, 14, 20, 11, 6, 15, 19, 8, 12, 17, 9, 5, 11, 14, 7, 10, 6];
    return (
        <svg className="c26-onda" viewBox="0 0 120 24" aria-hidden="true" preserveAspectRatio="none">
            {alturas.map((h, i) => (
                <rect key={i} x={i * 5} y={12 - h / 2} width="3" height={h} rx="1.5" fill="currentColor" />
            ))}
        </svg>
    );
}

export function Alfinete() {
    return (
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 1.8l4.2 4.2-2.4 1.2-2.6 2.6.4 3-1.4 1.4-6.6-6.6 1.4-1.4 3 .4 2.6-2.6z" />
            <path d="M5 11l-3.2 3.2" />
        </svg>
    );
}

export function Clipe() {
    return (
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13.5 7.5l-5.6 5.6a3.5 3.5 0 0 1-5-5L8.6 2.4a2.3 2.3 0 0 1 3.3 3.3l-5.6 5.6a1.2 1.2 0 0 1-1.7-1.7l5-5" />
        </svg>
    );
}

/** Relógio de parede, acertado pela hora da última mensagem (o relógio faz parte do enunciado). */
export function Relogio({ hora }: { hora: string }) {
    const [h, m] = hora.split(':').map(Number);
    const angM = (m || 0) * 6;
    const angH = ((h || 0) % 12) * 30 + (m || 0) * 0.5;
    return (
        <svg className="c26-relogio" viewBox="0 0 128 128" aria-hidden="true">
            <circle cx="64" cy="64" r="62" fill="#EFE9DA" />
            <circle cx="64" cy="64" r="52" fill="#FFFFFF" />
            {Array.from({ length: 12 }).map((_, i) => (
                <rect key={i} x="62" y="16" width="4" height="10" fill="#101218" transform={`rotate(${i * 30} 64 64)`} />
            ))}
            <rect x="61" y="34" width="6" height="32" fill="#101218" transform={`rotate(${angH} 64 64)`} />
            <rect className="c26-ponteiro" x="62" y="20" width="4" height="46" fill="#C2410C" transform={`rotate(${angM} 64 64)`} />
            <circle cx="64" cy="64" r="5" fill="#101218" />
        </svg>
    );
}

export function Prateleira() {
    return (
        <svg className="c26-prateleira" viewBox="0 0 220 18" aria-hidden="true" preserveAspectRatio="none">
            <rect x="0" y="0" width="220" height="10" fill="#332E46" />
            <rect x="18" y="10" width="8" height="8" fill="#332E46" />
            <rect x="194" y="10" width="8" height="8" fill="#332E46" />
        </svg>
    );
}
