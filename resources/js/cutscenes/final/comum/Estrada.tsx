import './estrada.css';

/**
 * Estrada de noite em perspectiva, usada nas idas das pontes: o salto de vinte anos
 * é um caminho, e as épocas em obra ficam na beira dele. Ocupa o quadro 1280 × 800.
 */
export default function Estrada({ ceu = '#14172A', horizonte = 330 }: { ceu?: string; horizonte?: number }) {
    const h = horizonte;
    return (
        <g aria-hidden="true">
            <defs>
                <linearGradient id="pt-ceu" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#07090D" />
                    <stop offset="1" stopColor={ceu} />
                </linearGradient>
                <linearGradient id="pt-chao" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#101218" />
                    <stop offset="1" stopColor="#1C1F28" />
                </linearGradient>
            </defs>
            <rect width={1280} height={h} fill="url(#pt-ceu)" />
            {Array.from({ length: 28 }, (_, i) => (
                <circle key={i} cx={(i * 211) % 1280} cy={30 + ((i * 97) % (h - 60))} r={i % 5 === 0 ? 2 : 1.2} fill="#F2F0E8" opacity={0.25 + (i % 4) * 0.15} />
            ))}
            <rect y={h} width={1280} height={800 - h} fill="url(#pt-chao)" />
            <path d={`M600 ${h}L680 ${h}L1180 800L100 800z`} fill="#22252E" />
            <path d={`M600 ${h}L100 800M680 ${h}L1180 800`} stroke="#5B606B" strokeWidth={4} />
            <path className="pt-faixa" d={`M640 ${h}L640 800`} stroke="#FFB23E" strokeWidth={10} strokeDasharray="40 80" />
            {[-1, 1].map((lado) =>
                [0, 1, 2].map((i) => (
                    <g key={`${lado}-${i}`} style={{ transformOrigin: `${640 + lado * 90}px ${h}px` }}>
                        <rect
                            className="pt-poste"
                            x={640 + lado * 90 - 3}
                            y={h - 60}
                            width={6}
                            height={60}
                            fill="#7E8794"
                            style={{ ['--pt-dx' as string]: `${lado * 640}px`, animationDelay: `${-i * 0.53}s`, transformOrigin: `${640 + lado * 90}px ${h}px` }}
                        />
                    </g>
                )),
            )}
        </g>
    );
}
