/**
 * Tapume de obra das pontes da versão 1: as épocas que ainda não existem no jogo
 * (C, PHP, JavaScript) ficam atrás de um tapume com a placa "versão 2, em breve".
 * Desenho em SVG, com origem no canto de cima à esquerda; ocupa 560 × 360.
 */
const GROTESK = '"Space Grotesk", system-ui, sans-serif';
const MONO = '"IBM Plex Mono", ui-monospace, monospace';

export default function Tapume({
    x,
    y,
    letra,
    cor,
    ano,
    bilhete,
    escala = 1,
}: {
    x: number;
    y: number;
    /** O que está pintado nas tábuas: 'C', '<?php', 'JS'. */
    letra: string;
    /** Cor da extensão daquela época. */
    cor: string;
    ano: number;
    /** Papel pregado na madeira (a ponte 2 deixa "volto já"). */
    bilhete?: string;
    escala?: number;
}) {
    const tabuas = Array.from({ length: 10 }, (_, i) => i);
    return (
        <g transform={`translate(${x} ${y}) scale(${escala})`} aria-hidden="true">
            {/* sombra no chão */}
            <ellipse cx={280} cy={362} rx={300} ry={16} fill="#000000" opacity={0.35} />
            {/* pés de madeira */}
            <rect x={60} y={300} width={16} height={60} fill="#7A5232" />
            <rect x={484} y={300} width={16} height={60} fill="#7A5232" />
            {/* tábuas */}
            {tabuas.map((i) => (
                <g key={i}>
                    <rect x={i * 56} y={20 + (i % 3) * 4} width={54} height={300 - (i % 3) * 4} fill={i % 2 ? '#B98A57' : '#C49A6C'} />
                    <path d={`M${i * 56 + 10} ${60 + ((i * 37) % 90)}q8 6 0 14`} fill="none" stroke="#8C6238" strokeWidth={2} />
                    <circle cx={i * 56 + 27} cy={56} r={2.5} fill="#5B606B" />
                    <circle cx={i * 56 + 27} cy={278} r={2.5} fill="#5B606B" />
                </g>
            ))}
            {/* travessas */}
            <rect x={0} y={48} width={560} height={14} fill="#9C7448" />
            <rect x={0} y={270} width={560} height={14} fill="#9C7448" />
            {/* faixa zebrada no alto */}
            <clipPath id={`tapume-faixa-${ano}`}>
                <rect x={0} y={0} width={560} height={22} />
            </clipPath>
            <g clipPath={`url(#tapume-faixa-${ano})`}>
                <rect x={0} y={0} width={560} height={22} fill="#FFB23E" />
                {Array.from({ length: 20 }, (_, i) => (
                    <path key={i} d={`M${i * 36 - 20} 22l22 -22h16l-22 22z`} fill="#101218" />
                ))}
            </g>
            {/* letra pintada à mão, com escorrido */}
            <text x={170} y={232} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={letra.length > 2 ? 96 : 190} fill={cor} opacity={0.92} transform="rotate(-4 170 180)">
                {letra}
            </text>
            <path d="M120 236v22M196 240v14M232 234v30" stroke={cor} strokeWidth={6} strokeLinecap="round" opacity={0.8} />
            {/* placa */}
            <g transform="rotate(3 420 140)">
                <rect x={318} y={86} width={210} height={112} fill="#F7F4EA" stroke="#C9332B" strokeWidth={6} rx={4} />
                <text x={423} y={124} textAnchor="middle" fontFamily={GROTESK} fontWeight={700} fontSize={22} fill="#101218">
                    VERSÃO 2,
                </text>
                <text x={423} y={152} textAnchor="middle" fontFamily={GROTESK} fontWeight={700} fontSize={22} fill="#101218">
                    EM BREVE
                </text>
                <text x={423} y={182} textAnchor="middle" fontFamily={MONO} fontSize={16} fill="#5B606B">
                    obra: {ano}
                </text>
            </g>
            {bilhete && (
                <g transform="rotate(-7 400 250)">
                    <rect x={350} y={214} width={124} height={62} fill="#FFE08A" />
                    <circle cx={412} cy={222} r={4} fill="#C9332B" />
                    <text x={412} y={256} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={20} fill="#22334F">
                        {bilhete}
                    </text>
                </g>
            )}
            {/* cone e lâmpada de obra */}
            <g transform="translate(520 300)">
                <path d="M0 60L20 0h12l20 60z" fill="#FF7A2E" />
                <path d="M8 36h36l-4 -12h-28z" fill="#F7F4EA" />
                <rect x={-6} y={58} width={64} height={8} fill="#C9561C" />
            </g>
            <circle cx={540} cy={14} r={9} fill="#FFB23E" className="pp-pisca" style={{ animationDuration: '0.9s' }} />
        </g>
    );
}

/** Close do tapume, para o efeito {tipo: 'objeto', valor: 'placa de obra…'}. */
export function PlacaDeObra({ letra, cor, ano, bilhete }: { letra: string; cor: string; ano: number; bilhete?: string }) {
    return (
        <svg
            width={600}
            height={400}
            viewBox="0 0 600 400"
            role="img"
            aria-label={`Tapume de obra de ${ano} com ${letra} pintado e a placa versão 2, em breve${bilhete ? `, e um bilhete: ${bilhete}` : ''}`}
        >
            <Tapume x={20} y={20} letra={letra} cor={cor} ano={ano} bilhete={bilhete} />
        </svg>
    );
}
