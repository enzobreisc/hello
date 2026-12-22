import { semente } from './tempo';

export interface FundoCalmoProps {
    /** Cor de fundo (sempre escura, para os cartões lerem bem). */
    fundo: string;
    /** Cor dos sinais que sobem devagar. */
    cor: string;
    /** Sinais da época: hexadecimal em 1985, código C em 1989, LEDs em 2000. */
    sinais: string[];
    fonte?: string;
    rotulo: string;
    /** Faixa de cor na base, como no símbolo. */
    faixa: string;
}

/** Fundo dos cartões "Quem foi": quase parado, só sinais da época subindo devagar. */
export default function FundoCalmo({ fundo, cor, sinais, fonte = "'VT323', 'IBM Plex Mono', monospace", rotulo, faixa }: FundoCalmoProps) {
    const r = semente(sinais.length * 31 + 5);
    const itens = Array.from({ length: 26 }, (_, i) => ({
        x: 40 + r() * 1200,
        y: 80 + r() * 1500,
        s: 20 + Math.floor(r() * 3) * 8,
        d: 70 + r() * 60,
        o: 0.08 + r() * 0.14,
        t: sinais[i % sinais.length] ?? '',
    }));
    return (
        <svg viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice" role="img" aria-label={rotulo} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
            <rect width="1280" height="800" fill={fundo} />
            <g fontFamily={fonte} fill={cor}>
                {itens.map((it, i) => (
                    <text key={i} className="hp-deriva" style={{ ['--hp-dur' as string]: `${it.d}s`, ['--hp-atraso' as string]: `${-it.d * r()}s` }} x={it.x} y={it.y} fontSize={it.s} opacity={it.o}>
                        {it.t}
                    </text>
                ))}
            </g>
            <rect y="784" width="1280" height="16" fill={faixa} />
        </svg>
    );
}
