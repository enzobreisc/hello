import { janela, semente, suave } from './tempo';

export type EstiloDoTunel = 'crt' | 'janela-dupla' | 'bisel';

export interface TunelProps {
    /** Segundos desde o começo do túnel. */
    u: number;
    /** Duração total do túnel (acelera até o fim). */
    dur: number;
    fundo: string;
    cor: string;
    /** Cor de destaque (barra de título, menu). */
    destaque?: string;
    fichas: string[];
    estilo: EstiloDoTunel;
    fonte: string;
    /** Letreiro no centro (data e hora da chegada). */
    letreiro: string;
    corLetreiro?: string;
    seed: number;
}

/**
 * A tela vira corredor: molduras da época passam pela câmera e o código voa para fora.
 * 1985 em fósforo verde, 1989 em janelas de borda dupla azul, 2000 em janelas com bisel.
 */
export default function Tunel({ u, dur, fundo, cor, destaque = cor, fichas, estilo, fonte, letreiro, corLetreiro = '#F2F0E8', seed }: TunelProps) {
    const vel = 0.35 + suave(janela(u, 0, dur - 0.6)) * 0.9;
    const r = semente(seed);
    const itens = fichas.length ? Array.from({ length: 40 }, (_, i) => ({ texto: fichas[i % fichas.length]!, ang: r() * Math.PI * 2, fase: r(), vel: 0.6 + r() * 0.8 })) : [];
    const aneis = Array.from({ length: 12 }, (_, i) => {
        const fase = (i / 12 + u * vel * 0.32) % 1;
        return { s: Math.pow(fase, 2.2) * 9 + 0.05, o: Math.min(1, fase * 3) * (1 - fase * 0.6), i };
    });
    const letreiroOp = janela(u, 2.1, 3.1) * (1 - janela(u, dur - 1.4, dur - 0.8));
    return (
        <g>
            <rect width="1280" height="800" fill={fundo} />
            <circle cx="640" cy="400" r="70" fill={cor} opacity={0.16 + 0.08 * Math.sin(u * 8)} />
            {aneis.map((a) => {
                const w = 240 * a.s;
                const h = 176 * a.s;
                const x = 640 - w / 2;
                const y = 400 - h / 2;
                const sw = Math.max(1, 2.2 * a.s);
                if (estilo === 'crt') {
                    return <rect key={a.i} x={x} y={y} width={w} height={h} rx={10 * a.s} fill="none" stroke={cor} strokeWidth={sw} opacity={a.o * 0.8} />;
                }
                if (estilo === 'janela-dupla') {
                    const d = 5 * a.s;
                    return (
                        <g key={a.i} opacity={a.o * 0.9} fill="none" stroke={cor} strokeWidth={sw * 0.7}>
                            <rect x={x} y={y} width={w} height={h} />
                            <rect x={x + d} y={y + d} width={w - 2 * d} height={h - 2 * d} />
                            <rect x={x} y={y - 12 * a.s} width={w} height={10 * a.s} fill={destaque} stroke="none" />
                        </g>
                    );
                }
                return (
                    <g key={a.i} opacity={a.o * 0.9}>
                        <rect x={x} y={y} width={w} height={h} fill="none" stroke="#FFFFFF" strokeWidth={sw} />
                        <rect x={x + sw} y={y + sw} width={w - sw} height={h - sw} fill="none" stroke="#77776F" strokeWidth={sw} />
                        <rect x={x} y={y} width={w} height={14 * a.s} fill={destaque} />
                    </g>
                );
            })}
            <g fontFamily={fonte} fill={cor}>
                {itens.map((f, i) => {
                    const p = (f.fase + u * 0.18 * f.vel * (1 + vel)) % 1;
                    const d = Math.pow(p, 2) * 900;
                    return (
                        <text key={i} x={640 + Math.cos(f.ang) * d} y={400 + Math.sin(f.ang) * d * 0.7} fontSize={14 + p * 56} textAnchor="middle" opacity={Math.min(1, p * 4) * (1 - p * 0.5)}>
                            {f.texto}
                        </text>
                    );
                })}
            </g>
            {estilo !== 'bisel' && (
                <g opacity="0.16">
                    {Array.from({ length: 100 }, (_, i) => (
                        <rect key={i} y={i * 8} width="1280" height="2" fill="#000" />
                    ))}
                </g>
            )}
            <g opacity={letreiroOp}>
                <rect x="400" y="364" width="480" height="64" fill={fundo} />
                <rect x="400" y="364" width="480" height="64" fill="none" stroke={cor} strokeWidth="2" />
                <text x="640" y="408" textAnchor="middle" fontFamily={fonte} fontSize={estilo === 'bisel' ? 30 : 42} fill={corLetreiro}>
                    {letreiro}
                </text>
            </g>
        </g>
    );
}
