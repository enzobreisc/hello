import { EPOCAS, TelaDaEpoca } from './Epocas';

/** Posição de cada moldura na estante (a 'ida' do Final usa as mesmas contas). */
export const MOLDURA = { x0: 300, passo: 104, y: 74, largura: 96, altura: 100, tela: { dx: 8, dy: 8, l: 80, a: 50 } };

/**
 * Estante do fundo com as seis molduras (hello.asm a hello.md), cada uma com a tela
 * da sua época em miniatura. "acender" faz a luz do fim do dia passar por elas, uma por uma.
 */
export default function Molduras({ acender, chave, destaque = null }: { acender: boolean; chave: number; destaque?: number | null }) {
    const { x0, passo, y, largura, altura, tela } = MOLDURA;
    return (
        <g aria-hidden="true">
            {/* cobre a barra de luz do quarto, que fica atrás da estante */}
            <rect x={284} y={30} width={652} height={160} fill="#2B2740" />
            <rect x={286} y={182} width={648} height={10} rx={2} fill="#C9A46A" />
            <rect x={286} y={190} width={648} height={4} fill="#8A6A3E" />
            {EPOCAS.map((e, i) => {
                const x = x0 + i * passo;
                const aceso = destaque === null || destaque === i;
                return (
                    <g key={e.ext} style={{ opacity: aceso ? 1 : 0.55, transition: 'opacity 0.8s' }}>
                        <rect x={x} y={y} width={largura} height={altura} fill={e.barra} rx={3} />
                        <rect x={x + 5} y={y + 5} width={largura - 10} height={altura - 10} fill="#F2F0E8" />
                        <svg x={x + tela.dx} y={y + tela.dy} width={tela.l} height={tela.a} viewBox="0 0 1280 800">
                            <TelaDaEpoca i={i} />
                        </svg>
                        <text
                            x={x + largura / 2}
                            y={y + 76}
                            textAnchor="middle"
                            fontFamily='"IBM Plex Mono", ui-monospace, monospace'
                            fontWeight={600}
                            fontSize={13}
                            letterSpacing={-0.6}
                            fill="#101218"
                        >
                            hello<tspan fill={e.barra === '#C9C6BC' ? '#6B6F78' : e.barra}>{e.ext}</tspan>
                        </text>
                        <text x={x + largura / 2} y={y + 91} textAnchor="middle" fontFamily='"IBM Plex Mono", ui-monospace, monospace' fontSize={13} fill="#59606E">
                            {e.ano}
                        </text>
                    </g>
                );
            })}
            {acender && (
                <g key={chave}>
                    {EPOCAS.map((e, i) => (
                        <rect
                            key={e.ext}
                            className="fm-brilho"
                            x={x0 + i * passo - 4}
                            y={y - 4}
                            width={largura + 8}
                            height={altura + 8}
                            rx={6}
                            fill="#FFD08A"
                            style={{ animationDelay: `${0.3 + i * 0.45}s` }}
                        />
                    ))}
                </g>
            )}
        </g>
    );
}
