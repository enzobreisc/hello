import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import '../../tema/fontes.css';
import './quadro.css';
import { alternarSom, aoMudarSom, somLigado } from './somAbertura';
import type { Alvo, Luz } from './reacao';
import { GERAL } from './reacao';

const LUZES: Record<Luz, [string, number]> = {
    neutra: ['#070A1C', 0],
    quente: ['#FFB23E', 0.09],
    fria: ['#070A1C', 0.3],
    tensa: ['#8C1D1D', 0.2],
    escura: ['#070A1C', 0.16],
    suave: ['#FFE7B0', 0.07],
};

/** Transformação de câmera: centra o alvo no quadro sem mostrar a borda do cenário. */
export function transformDaCamera(a: Alvo): string {
    const s = Math.max(1, a.s);
    const meiaL = 640 / s;
    const meiaA = 400 / s;
    const x = Math.min(1280 - meiaL, Math.max(meiaL, a.x));
    const y = Math.min(800 - meiaA, Math.max(meiaA, a.y));
    return `translate(640px, 400px) scale(${s}) translate(${-x}px, ${-y}px)`;
}

export interface QuadroProps {
    rotulo: string;
    reduzir: boolean;
    children: ReactNode;
    camera?: Alvo;
    luz?: Luz;
    /** Escurecimento extra (luz apagada, porta fechada), 0..1. */
    breu?: number;
    tremer?: string | null;
    piscar?: string | null;
    fusao?: string | null;
    interjeicao?: { texto: string; chave: string } | null;
    /** Camadas HTML por cima do desenho (objetos, faixas, botões). */
    sobre?: ReactNode;
    /** Mostrar o botão de som no canto. */
    botaoSom?: boolean;
    /** Câmera sem transição CSS (a ida calcula a câmera quadro a quadro). */
    cameraDireta?: boolean;
}

export function useSom(): [boolean, () => void] {
    const [ligado, setLigado] = useState(somLigado());
    useEffect(() => aoMudarSom(setLigado), []);
    return [ligado, alternarSom];
}

export function BotaoSom() {
    const [ligado, alternar] = useSom();
    return (
        <button type="button" className="hp-botao" aria-pressed={ligado} onClick={alternar}>
            {ligado ? 'Som: ligado' : 'Som: desligado'}
        </button>
    );
}

/** Moldura comum dos palcos: SVG 1280×800, câmera, tremor, luz por emoção, flash e interjeição. */
export default function Quadro({
    rotulo,
    reduzir,
    children,
    camera = GERAL,
    luz = 'neutra',
    breu = 0,
    tremer = null,
    piscar = null,
    fusao = null,
    interjeicao = null,
    sobre,
    botaoSom = true,
    cameraDireta = false,
}: QuadroProps) {
    const tremorRef = useRef<SVGGElement>(null);
    const flashRef = useRef<SVGRectElement>(null);
    const fusaoRef = useRef<SVGRectElement>(null);
    const interRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!tremer || reduzir || !tremorRef.current) return;
        const passos = [0, 9, -8, 7, -6, 4, -3, 2, 0];
        tremorRef.current.animate(
            passos.map((d, i) => ({ transform: `translate(${d}px, ${i % 2 ? -d * 0.5 : d * 0.4}px)` })),
            { duration: 620, easing: 'ease-out' },
        );
    }, [tremer, reduzir]);

    useEffect(() => {
        if (!piscar || !flashRef.current) return;
        flashRef.current.animate(
            reduzir ? [{ opacity: 0 }, { opacity: 0.12 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0.22 }, { opacity: 0 }, { opacity: 0.16 }, { opacity: 0 }],
            { duration: reduzir ? 600 : 420 },
        );
    }, [piscar, reduzir]);

    useEffect(() => {
        if (!fusao || !fusaoRef.current) return;
        const k = reduzir
            ? [{ opacity: 0 }, { opacity: 0.6 }, { opacity: 0 }]
            : [{ opacity: 0 }, { opacity: 0.82 }, { opacity: 0.1 }, { opacity: 0.82 }, { opacity: 0.1 }, { opacity: 0.82 }, { opacity: 0 }];
        fusaoRef.current.animate(k, { duration: 3200, easing: 'ease-in-out' });
    }, [fusao, reduzir]);

    useEffect(() => {
        if (!interjeicao || !interRef.current) return;
        interRef.current.animate(
            reduzir
                ? [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }]
                : [
                      { opacity: 0, transform: 'scale(0.4) rotate(-6deg)' },
                      { opacity: 1, transform: 'scale(1.12) rotate(2deg)', offset: 0.12 },
                      { opacity: 1, transform: 'scale(1) rotate(0deg)', offset: 0.22 },
                      { opacity: 1, transform: 'scale(1) rotate(0deg)', offset: 0.75 },
                      { opacity: 0, transform: 'scale(1.06) translateY(-10px)' },
                  ],
            { duration: 1700, easing: 'ease-out', fill: 'both' },
        );
    }, [interjeicao, reduzir]);

    const [corLuz, opLuz] = LUZES[luz];

    return (
        <div className={`hp-quadro${reduzir ? ' hp-reduzir' : ''}`}>
            <svg viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice" role="img" aria-label={rotulo}>
                <g className="hp-camera" style={{ transform: transformDaCamera(reduzir && !cameraDireta ? GERAL : camera), transition: cameraDireta ? 'none' : undefined }}>
                    <g ref={tremorRef}>{children}</g>
                </g>
                <rect className={`hp-luz ${luz}`} width="1280" height="800" fill={corLuz} opacity={opLuz} aria-hidden="true" />
                <rect className="hp-luz" width="1280" height="800" fill="#05060A" opacity={breu} aria-hidden="true" />
                <rect ref={fusaoRef} width="1280" height="800" fill="#070A1C" opacity="0" aria-hidden="true" />
                <rect ref={flashRef} width="1280" height="800" fill="#F2F0E8" opacity="0" aria-hidden="true" />
            </svg>
            {interjeicao && (
                <div ref={interRef} key={interjeicao.chave} className="hp-interjeicao" aria-hidden="true">
                    {interjeicao.texto}
                </div>
            )}
            {sobre}
            {botaoSom && (
                <div className="hp-som">
                    <BotaoSom />
                </div>
            )}
        </div>
    );
}
