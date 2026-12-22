import { useEffect, useRef, useSyncExternalStore, type RefObject } from 'react';

import { RITMO_DA_IDA } from './ritmo';
import { som, type Deixa } from './somFinal';

/**
 * Motor das animações de 'ida'. A cena inteira é descrita em segundos, como
 * trilhas de keyframes (Web Animations API) mais uma função quadro(s) para o que
 * é texto ou contagem. Um relógio só (requestAnimationFrame) leva todas as
 * trilhas ao mesmo tempo: dá para pausar, pular e rever qualquer instante.
 */
export type Passo = [segundos: number, props: Keyframe];

export interface Trilha {
    /** Seletor CSS dentro do quadro do palco (ex.: '[data-t="modem"]'). */
    sel: string;
    passos: Passo[];
}

export interface RoteiroDaIda {
    duracao: number;
    trilhas: Trilha[];
    deixas?: Array<[number, Deixa]>;
    /** Instantes mostrados, com fade entre eles, quando o jogador pede menos movimento. */
    marcos: number[];
    quadro?: (s: number) => void;
}

const SUAVE = 'cubic-bezier(0.42, 0, 0.58, 1)';

/** Controle da página de dev: fixa o tempo da ida para rever um quadro. */
type ControleDev = { tempo: number | null };
const controle: ControleDev = { tempo: null };
const ouvintesDev = new Set<() => void>();
export const controleDev = {
    get tempo() {
        return controle.tempo;
    },
    fixar(t: number | null) {
        controle.tempo = t;
        ouvintesDev.forEach((f) => f());
    },
    assinar(f: () => void) {
        ouvintesDev.add(f);
        return () => ouvintesDev.delete(f);
    },
};
export function useTempoDev(): number | null {
    return useSyncExternalStore(controleDev.assinar, () => controle.tempo, () => null);
}

function montarKeyframes(passos: Passo[], duracao: number): Keyframe[] {
    const ordenados = [...passos].sort((a, b) => a[0] - b[0]);
    const kfs: Keyframe[] = ordenados.map(([t, props]) => ({
        easing: SUAVE,
        ...props,
        offset: Math.min(1, Math.max(0, t / duracao)),
    }));
    if (kfs[0].offset !== 0) kfs.unshift({ ...kfs[0], offset: 0, easing: 'linear' });
    if (kfs[kfs.length - 1].offset !== 1) kfs.push({ ...kfs[kfs.length - 1], offset: 1 });
    return kfs;
}

const FADE = 0.4;

export function useIda(
    raiz: RefObject<HTMLElement | null>,
    roteiro: RoteiroDaIda,
    { reduzir, ativa, onFim }: { reduzir: boolean; ativa: boolean; onFim: () => void },
) {
    const cortina = useRef<HTMLDivElement>(null);
    const progresso = useRef<HTMLDivElement>(null);
    const fimRef = useRef(onFim);
    fimRef.current = onFim;
    const terminou = useRef(false);

    const pular = () => {
        if (terminou.current) return;
        terminou.current = true;
        fimRef.current();
    };

    useEffect(() => {
        const el = raiz.current;
        if (!el || !ativa) return;
        terminou.current = false;
        const D = roteiro.duracao;
        const anims: Animation[] = [];
        for (const trilha of roteiro.trilhas) {
            const kfs = montarKeyframes(trilha.passos, D);
            el.querySelectorAll(trilha.sel).forEach((alvo) => {
                const a = alvo.animate(kfs, { duration: D * 1000, fill: 'both' });
                a.pause();
                anims.push(a);
            });
        }
        // movimento reduzido: um quadro por marco, a ida inteira em cerca de 10 s
        const SLIDE = Math.max(1.1, Math.min(2.6, 10 / roteiro.marcos.length));
        let raf = 0;
        const t0 = performance.now();
        let anterior = -1;
        const mostrar = (s: number) => {
            const ms = Math.max(0, Math.min(D, s)) * 1000;
            for (const a of anims) a.currentTime = ms;
            roteiro.quadro?.(Math.max(0, Math.min(D, s)));
            if (progresso.current) progresso.current.style.transform = `scaleX(${(Math.min(D, s) / D).toFixed(4)})`;
        };
        const passo = (agora: number) => {
            const fixo = controleDev.tempo;
            // o carimbo do primeiro quadro pode ser anterior a t0: nunca deixe o tempo negativo
            const real = Math.max(0, (agora - t0) / 1000);
            const decorrido = real * RITMO_DA_IDA;
            if (fixo !== null) {
                mostrar(fixo);
                if (cortina.current) cortina.current.style.opacity = '0';
            } else if (reduzir) {
                const i = Math.floor(real / SLIDE);
                const local = real - i * SLIDE;
                const ultimo = i >= roteiro.marcos.length - 1;
                if (i >= roteiro.marcos.length) {
                    pular();
                    return;
                }
                mostrar(roteiro.marcos[i]);
                const op = local < FADE ? 1 - local / FADE : !ultimo && local > SLIDE - FADE ? (local - (SLIDE - FADE)) / FADE : 0;
                if (cortina.current) cortina.current.style.opacity = op.toFixed(3);
            } else {
                mostrar(decorrido);
                for (const [t, deixa] of roteiro.deixas ?? []) if (anterior < t && decorrido >= t) som.tocar(deixa);
                anterior = decorrido;
                if (decorrido >= D) {
                    pular();
                    return;
                }
            }
            raf = requestAnimationFrame(passo);
        };
        raf = requestAnimationFrame(passo);
        return () => {
            cancelAnimationFrame(raf);
            anims.forEach((a) => a.cancel());
        };
        // o roteiro é estático por palco; reinicia só quando a ida começa ou o modo muda
    }, [ativa, reduzir]);

    return { cortina, progresso, pular };
}

/** Interpolação utilitária para quadro(s). */
export const entre = (s: number, a: number, b: number) => Math.max(0, Math.min(1, (s - a) / (b - a)));
export const suave = (s: number, a: number, b: number) => {
    const x = entre(s, a, b);
    return x * x * (3 - 2 * x);
};

/** Escreve texto num elemento só quando muda (evita trabalho a cada quadro). */
export function escrever(el: Element | null | undefined, texto: string) {
    if (el && el.textContent !== texto) el.textContent = texto;
}

/** Faixas de cima e de baixo da 'ida', iguais às da abertura: ano, hello.ext e a frase. */
export function Faixas({
    anoRef,
    extRef,
    fraseRef,
    progresso,
    anoInicial,
    extInicial,
    corInicial,
}: {
    anoRef: RefObject<HTMLDivElement | null>;
    extRef: RefObject<HTMLSpanElement | null>;
    fraseRef: RefObject<HTMLDivElement | null>;
    progresso: RefObject<HTMLDivElement | null>;
    anoInicial: number;
    extInicial: string;
    corInicial: string;
}) {
    return (
        <>
            <div className="pp-faixa-topo" aria-hidden="true" />
            <div className="pp-faixa-base">
                <div ref={anoRef} className="pp-ano" aria-live="off">
                    {anoInicial}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div className="pp-marca">
                        hello
                        <span ref={extRef} style={{ color: corInicial }}>
                            {extInicial}
                        </span>
                    </div>
                    <div ref={fraseRef} className="pp-frase" />
                </div>
                <div ref={progresso} className="pp-progresso" style={{ transform: 'scaleX(0)' }} />
            </div>
        </>
    );
}
