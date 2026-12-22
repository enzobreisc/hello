/**
 * Gestos: braço como traço grosso na cor da manga e mão como forma simples,
 * no mesmo jeito dos desenhos de costas (design/svg/dev-*.svg).
 * Ombros em (34, 96) e (86, 96).
 */
import type { ReactNode } from 'react';

import type { Gesto } from '../emocoes';
import { CONTORNO, PAPEL } from '../cores';

type TipoMao = 'punho' | 'aberta' | 'polegar' | 'indicador' | 'nenhuma';

interface Braco {
    d: string;
    mao: TipoMao;
    x: number;
    y: number;
    rot?: number;
    classe?: string;
}

interface DesenhoGesto {
    bracos: Braco[];
    /** Desenhado atrás da cabeça (mão na nuca). */
    atras?: boolean;
    objeto?: ReactNode;
}

const GESTOS: Record<Exclude<Gesto, 'nenhum'>, DesenhoGesto> = {
    aceno: { bracos: [{ d: 'M88 100Q104 88 100 64', mao: 'aberta', x: 100, y: 60, rot: 12, classe: 'ret-aceno' }] },
    punho_cima: { bracos: [{ d: 'M88 100Q106 84 98 60', mao: 'punho', x: 98, y: 56, rot: 0 }] },
    maos_ao_alto: {
        bracos: [
            { d: 'M32 100Q14 80 20 56', mao: 'aberta', x: 20, y: 51, rot: -18 },
            { d: 'M88 100Q106 80 100 56', mao: 'aberta', x: 100, y: 51, rot: 18 },
        ],
    },
    maos_cintura: {
        bracos: [
            { d: 'M30 98Q8 108 22 124', mao: 'nenhuma', x: 0, y: 0 },
            { d: 'M90 98Q112 108 98 124', mao: 'nenhuma', x: 0, y: 0 },
        ],
    },
    bracos_cruzados: {
        bracos: [
            { d: 'M30 102Q50 116 80 106', mao: 'punho', x: 82, y: 105, rot: -80 },
            { d: 'M90 102Q70 114 40 108', mao: 'punho', x: 38, y: 107, rot: 80 },
        ],
    },
    mao_queixo: { bracos: [{ d: 'M88 104Q86 88 70 82', mao: 'indicador', x: 66, y: 79, rot: -10 }] },
    punho: {
        bracos: [
            { d: 'M32 100Q18 94 24 80', mao: 'punho', x: 24, y: 76, classe: 'ret-sacode' },
            { d: 'M88 100Q102 94 96 80', mao: 'punho', x: 96, y: 76, classe: 'ret-sacode' },
        ],
    },
    maos_abertas: {
        bracos: [
            { d: 'M32 100Q16 96 16 80', mao: 'aberta', x: 16, y: 75, rot: -28 },
            { d: 'M88 100Q104 96 104 80', mao: 'aberta', x: 104, y: 75, rot: 28 },
        ],
    },
    polegar: { bracos: [{ d: 'M88 100Q104 92 98 76', mao: 'polegar', x: 98, y: 72 }] },
    cafe: {
        bracos: [{ d: 'M88 104Q98 98 90 88', mao: 'punho', x: 88, y: 88 }],
        objeto: (
            <g>
                <path d="M78 72Q76 68 78 64M84 72Q82 68 84 64" fill="none" stroke={PAPEL} strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
                <rect x="73" y="75" width="14" height="15" rx="2" fill={PAPEL} stroke={CONTORNO} strokeWidth="1.3" />
                <path d="M73 79H87" stroke="#7A2E5D" strokeWidth="2.4" />
                <path d="M73 79Q67 80 68 85Q69 88 73 87" fill="none" stroke={CONTORNO} strokeWidth="1.3" />
            </g>
        ),
    },
    maos_juntas: {
        bracos: [
            { d: 'M32 100Q42 112 55 104', mao: 'indicador', x: 56, y: 101, rot: 40 },
            { d: 'M88 100Q78 112 65 104', mao: 'indicador', x: 64, y: 101, rot: -40 },
        ],
    },
    mao_nuca: {
        atras: true,
        bracos: [{ d: 'M88 100Q106 72 88 42', mao: 'aberta', x: 87, y: 38, rot: -30 }],
    },
    maos_rosto: {
        bracos: [
            { d: 'M30 100Q24 86 38 70', mao: 'aberta', x: 39, y: 65, rot: 18 },
            { d: 'M90 100Q96 86 82 70', mao: 'aberta', x: 81, y: 65, rot: -18 },
        ],
    },
    enxuga_testa: { bracos: [{ d: 'M88 100Q106 66 84 40', mao: 'aberta', x: 80, y: 35, rot: -70 }] },
    aponta: { bracos: [{ d: 'M88 100Q104 94 102 82', mao: 'indicador', x: 101, y: 78, rot: -30 }] },
    mao_peito: { bracos: [{ d: 'M88 100Q84 112 72 104', mao: 'aberta', x: 69, y: 102, rot: -70 }] },
};

function Mao({ tipo, pele }: { tipo: TipoMao; pele: string }): ReactNode {
    const c = { fill: pele, stroke: CONTORNO, strokeWidth: 1.3, strokeLinejoin: 'round' as const };
    switch (tipo) {
        case 'punho':
            return (
                <g>
                    <rect x="-6" y="-5.4" width="12" height="11" rx="4.4" {...c} />
                    <path d="M-2 -5V-1M2 -5V-1" stroke={CONTORNO} strokeWidth="0.9" />
                </g>
            );
        case 'aberta':
            return (
                <g>
                    {[-4.2, -1.4, 1.4, 4.2].map((x, i) => (
                        <rect key={i} x={x - 1.4} y={-11 + Math.abs(x) * 0.4} width="2.8" height="9" rx="1.4" {...c} />
                    ))}
                    <rect x="-8" y="-3" width="8" height="3" rx="1.5" transform="rotate(-30 -4 -1.5)" {...c} />
                    <ellipse rx="5.8" ry="5.4" {...c} />
                </g>
            );
        case 'polegar':
            return (
                <g>
                    <rect x="-2.6" y="-13" width="5" height="10" rx="2.5" {...c} />
                    <rect x="-6" y="-5" width="12" height="11" rx="4.4" {...c} />
                    <path d="M-6 -1H2M-6 2.4H2" stroke={CONTORNO} strokeWidth="0.9" />
                </g>
            );
        case 'indicador':
            return (
                <g>
                    <rect x="-1.4" y="-14" width="4.4" height="11" rx="2.2" {...c} />
                    <rect x="-6" y="-5" width="12" height="11" rx="4.4" {...c} />
                </g>
            );
        case 'nenhuma':
            return null;
    }
}

export function gestoAtras(gesto: Gesto): boolean {
    return gesto !== 'nenhum' && GESTOS[gesto].atras === true;
}

export default function Bracos({ gesto, manga, pele }: { gesto: Gesto; manga: string; pele: string }) {
    if (gesto === 'nenhum') {
        return null;
    }
    const g = GESTOS[gesto];
    return (
        <g key={gesto} className={`ret-bracos ret-surge ret-gesto-${gesto}`}>
            {g.bracos.map((b, i) => (
                <g key={i}>
                    <path d={b.d} fill="none" stroke={CONTORNO} strokeWidth="13.6" strokeLinecap="round" />
                    <path d={b.d} fill="none" stroke={manga} strokeWidth="11" strokeLinecap="round" />
                    {b.mao !== 'nenhuma' && (
                        <g transform={`translate(${b.x} ${b.y}) rotate(${b.rot ?? 0})`}>
                            <g className={b.classe}>
                                <Mao tipo={b.mao} pele={pele} />
                            </g>
                        </g>
                    )}
                </g>
            ))}
            {g.objeto}
        </g>
    );
}
