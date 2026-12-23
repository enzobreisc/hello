/**
 * Pequenos objetos de cenário que reagem ao progresso da história: o bilhete que aparece quando a
 * missão é dada, a folhinha com o dia certo, o cacto do laboratório que cresce de janeiro a dezembro,
 * a recompensa de uma época que vai parar na parede da seguinte. Tudo em coordenadas do quadro.
 */

const TINTA = '#101218';

/** Bilhete adesivo, escrito à mão (a fonte é a do caderno). Entra com um pequeno "colar". */
export function PostIt({ x, y, texto, cor = '#FFE27A', giro = -4, largura = 74 }: { x: number; y: number; texto: string[]; cor?: string; giro?: number; largura?: number }) {
    return (
        <g transform={`translate(${x} ${y}) rotate(${giro})`}>
            <g className="ex-cola">
            <rect width={largura} height={largura} fill={cor} />
            <rect width={largura} height={9} fill="#000" opacity={0.06} />
            {texto.map((t, i) => (
                <text key={i} x={7} y={26 + i * 17} fontFamily="'IBM Plex Mono', monospace" fontSize={12.5} fontWeight={600} fill="#22334F">
                    {t}
                </text>
            ))}
            </g>
        </g>
    );
}

/** Folhinha de mesa ou de parede: mês em cima, dia grande. */
export function Folhinha({ x, y, mes, dia, ano, escala = 1, cor = '#D9533B' }: { x: number; y: number; mes: string; dia: number | string; ano?: number; escala?: number; cor?: string }) {
    return (
        <g transform={`translate(${x} ${y}) scale(${escala})`}>
            <rect width={74} height={82} rx={3} fill="#FBF7EA" />
            <rect width={74} height={22} rx={3} fill={cor} />
            <text x={37} y={16} textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize={12} fontWeight={700} fill="#FBF7EA">
                {mes}
            </text>
            <text x={37} y={58} textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize={30} fontWeight={700} fill={TINTA}>
                {dia}
            </text>
            {ano ? (
                <text x={37} y={75} textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize={10} fill="#5A5D6B">
                    {ano}
                </text>
            ) : null}
        </g>
    );
}

/**
 * Cacto num copo de requeijão, na ponta da bancada. Em janeiro é um toco; em dezembro, tem braço e flor.
 * `idade` de 0 a 3.
 */
export function Cacto({ x, y, idade }: { x: number; y: number; idade: 0 | 1 | 2 | 3 }) {
    const alto = [26, 40, 54, 62][idade];
    return (
        <g transform={`translate(${x} ${y})`}>
            {/* corpo */}
            <rect x={-11} y={-28 - alto} width={22} height={alto + 6} rx={11} fill="#3E7D4A" />
            <path d={`M-4 ${-24 - alto}V-26M4 ${-24 - alto}V-26`} stroke="#2E5E37" strokeWidth={2} />
            {idade >= 2 ? <path d={`M10 ${-36 - alto * 0.3}h10a6 6 0 0 0 6 -6v-16`} fill="none" stroke="#3E7D4A" strokeWidth={10} strokeLinecap="round" /> : null}
            {idade >= 3 ? (
                <g transform={`translate(0 ${-30 - alto})`}>
                    <g className="ex-flor">
                        <circle r={7} fill="#E8A0D8" />
                        <circle r={3} fill="#FFD84A" />
                    </g>
                </g>
            ) : null}
            {/* copo de vidro com etiqueta */}
            <path d="M-20 -30H20L17 0H-17Z" fill="#A9BEDD" opacity={0.55} />
            <rect x={-14} y={-20} width={28} height={10} fill="#FBF7EA" />
            <text x={0} y={-12} textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize={7} fontWeight={700} fill="#22334F">
                {idade >= 3 ? 'EXISTE' : 'SEM NOME'}
            </text>
        </g>
    );
}

/** Pilha de formulário contínuo, com as bordas picotadas: cresce a cada relatório impresso. */
export function PilhaDeFormulario({ x, y, folhas }: { x: number; y: number; folhas: number }) {
    return (
        <g transform={`translate(${x} ${y})`}>
            {Array.from({ length: folhas }, (_, i) => (
                <g key={i} transform={`translate(${(i % 2) * 3 - 1} ${-i * 5})`}>
                    <rect width={120} height={5} fill={i % 2 ? '#F2F0E8' : '#E6F0E0'} />
                    <rect width={8} height={5} fill="#D5D2C4" />
                    <rect x={112} width={8} height={5} fill="#D5D2C4" />
                </g>
            ))}
        </g>
    );
}

/** O boleto quitado da Dona Marlene, emoldurado: "pago uma só vez". */
export function BoletoNaParede({ x, y, escala = 1 }: { x: number; y: number; escala?: number }) {
    return (
        <g transform={`translate(${x} ${y}) scale(${escala})`}>
            <g className="ex-pendura">
            <path d="M55 -18L20 0M55 -18L90 0" stroke="#5A4632" strokeWidth={2} />
            <rect width={110} height={74} fill="#7A4A2A" />
            <rect x={7} y={7} width={96} height={60} fill="#FBF7EA" />
            {[0, 1, 2, 3].map((i) => (
                <rect key={i} x={14} y={15 + i * 8} width={60 - i * 8} height={3} fill="#2D6CA2" opacity={0.6} />
            ))}
            {Array.from({ length: 16 }, (_, i) => (
                <rect key={i} x={14 + i * 5} y={52} width={i % 3 ? 2 : 3} height={10} fill={TINTA} />
            ))}
            <g transform="translate(78 40) rotate(-14)">
                <rect x={-24} y={-10} width={48} height={18} fill="none" stroke="#1E5C3A" strokeWidth={2.5} />
                <text x={0} y={4} textAnchor="middle" fontFamily="Tahoma, Verdana, sans-serif" fontSize={10} fontWeight={700} fill="#1E5C3A">
                    PAGO
                </text>
            </g>
            </g>
        </g>
    );
}

/** A folha do caderno da Dalva, presa com fita: "existe" de um lado. */
export function FolhaExiste({ x, y, giro = 5 }: { x: number; y: number; giro?: number }) {
    return (
        <g transform={`translate(${x} ${y}) rotate(${giro})`}>
            <rect width={64} height={82} fill="#FBF7EA" />
            <rect x={8} width={2} height={82} fill="#E8908A" />
            {[0, 1, 2, 3, 4].map((i) => (
                <rect key={i} x={12} y={18 + i * 13} width={48} height={1} fill="#A9BEDD" />
            ))}
            <text x={36} y={42} textAnchor="middle" fontFamily="'IBM Plex Mono', monospace" fontSize={13} fontWeight={700} fill="#22334F" transform="rotate(-6 36 42)">
                existe
            </text>
            <rect x={20} y={-6} width={26} height={11} fill="#F2F0E8" opacity={0.7} />
        </g>
    );
}

/** O crachá de revisor do time, pendurado pelo cordão. */
export function CrachaPendurado({ x, y }: { x: number; y: number }) {
    return (
        <g transform={`translate(${x} ${y})`}>
            <g className="ex-balanca">
            <path d="M0 0L-14 34M0 0L14 34" stroke="#B79CFF" strokeWidth={3} fill="none" />
            <rect x={-22} y={34} width={44} height={58} rx={5} fill="#F2F0E8" />
            <rect x={-22} y={34} width={44} height={14} rx={5} fill="#B79CFF" />
            <circle cx={0} cy={64} r={9} fill="#D5D2E2" />
            <rect x={-14} y={78} width={28} height={4} fill={TINTA} opacity={0.6} />
            </g>
        </g>
    );
}
