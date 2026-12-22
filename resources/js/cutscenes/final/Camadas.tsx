import q1985 from '../../../../design/svg/quarto-1985.svg?raw';
import q1989 from '../../../../design/svg/quarto-1989.svg?raw';
import q2000 from '../../../../design/svg/quarto-2000.svg?raw';
import q2005 from '../../../../design/svg/quarto-2005.svg?raw';
import q2015 from '../../../../design/svg/quarto-2015.svg?raw';
import t1985 from '../../../../design/svg/tela-1985.svg?raw';
import t1989 from '../../../../design/svg/tela-1989.svg?raw';
import t2000 from '../../../../design/svg/tela-2000.svg?raw';
import t2005 from '../../../../design/svg/tela-2005.svg?raw';
import t2015 from '../../../../design/svg/tela-2015.svg?raw';
import { Camada, interiorDoSvg } from '../comum/svg';
import { EPOCAS } from './Epocas';

const QUARTOS = [q1985, q1989, q2000, q2005, q2015].map(interiorDoSvg);
const TELAS = [t1985, t1989, t2000, t2005, t2015].map(interiorDoSvg);
export const LARGURA_FATIA = 1280 / 6;

/**
 * Os recados dos antigos como camadas do mesmo quarto: cada recado abre uma faixa
 * vertical com o quarto daquela época, no mesmo lugar da parede. Os seis quartos
 * foram desenhados com a mesma planta, então as faixas se encaixam como um quarto só.
 * A última faixa (à direita) continua sendo 2026.
 */
/** Ano e extensão de cada faixa, por cima de tudo (a estante não pode cobrir). */
export function RotulosDasCamadas({ quantas }: { quantas: number }) {
    return (
        <g aria-hidden="true" pointerEvents="none">
            {/* filete na cor de cada época e o nome do arquivo no alto da faixa */}
            {EPOCAS.slice(0, quantas).map((e, i) => (
                <g key={e.ext} className="fm-fatia">
                    <rect x={i * LARGURA_FATIA + 12} y={46} width={150} height={3} fill={e.barra} />
                    <rect x={i * LARGURA_FATIA + 12} y={14} width={150} height={34} rx={4} fill="#101218" opacity={0.85} />
                    <text x={i * LARGURA_FATIA + 22} y={37} fontFamily='"IBM Plex Mono", ui-monospace, monospace' fontWeight={600} fontSize={15} fill="#F2F0E8">
                        hello<tspan fill={e.cor}>{e.ext}</tspan>
                        <tspan fill="#B9BCC8" fontWeight={400}>{` ${e.ano}`}</tspan>
                    </text>
                </g>
            ))}
        </g>
    );
}

export default function Camadas({ quantas, falando }: { quantas: number; falando: number | null }) {
    return (
        <g aria-hidden="true">
            <defs>
                {QUARTOS.map((_, i) => (
                    <clipPath key={i} id={`fm-fatia-${i}`}>
                        <rect x={i * LARGURA_FATIA} y={0} width={LARGURA_FATIA + 0.5} height={800} />
                    </clipPath>
                ))}
            </defs>
            {QUARTOS.map((q, i) =>
                i < quantas ? (
                    <g key={i} clipPath={`url(#fm-fatia-${i})`}>
                        <g className="fm-fatia" style={{ opacity: falando === null || falando === i ? 1 : 0.82, transition: 'opacity 0.8s' }}>
                            <Camada svg={q} />
                            <Camada svg={TELAS[i]} />
                            <rect x={(i + 1) * LARGURA_FATIA - 2} y={0} width={4} height={800} fill={EPOCAS[i].barra} opacity={0.9} />
                        {falando !== null && falando !== i && <rect x={i * LARGURA_FATIA} width={LARGURA_FATIA} height={800} fill="#101218" opacity={0.3} />}
                        </g>
                    </g>
                ) : null,
            )}
        </g>
    );
}
