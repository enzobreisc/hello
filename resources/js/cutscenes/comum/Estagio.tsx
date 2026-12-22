import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import '../../tema/fontes.css';
import './estagio.css';
import { casar, luzDaEmocao, type Reacoes } from './reacoes';
import { ambienteDoTexto, deixaDoTexto, som, useSomLigado, type Ambiente, type Deixa } from './somFinal';

export const LARGURA = 1280;
export const ALTURA = 800;

/** Ponto para onde a câmera vai num efeito de zoom: centro (x, y) e escala. */
export interface Foco {
    x: number;
    y: number;
    s: number;
}

/** Registro de partes da cena que tremem ou piscam ("tela", "cadeira", "caneca"...). */
export function useAlvos() {
    const mapa = useRef(new Map<string, Element>());
    const alvo = useCallback(
        (nome: string) => (el: Element | null) => {
            if (el) mapa.current.set(nome, el);
            else mapa.current.delete(nome);
        },
        [],
    );
    return { mapa, alvo };
}

export type Alvos = ReturnType<typeof useAlvos>;

/** Escala de "cobrir": o quadro de 1280 × 800 preenche o espaço do palco, cortando as sobras. */
function useEscala() {
    const ref = useRef<HTMLDivElement>(null);
    const [caixa, setCaixa] = useState({ k: 1, x: 0, y: 0 });
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        const medir = () => {
            const w = el.clientWidth;
            const h = el.clientHeight;
            if (!w || !h) return;
            const k = Math.max(w / LARGURA, h / ALTURA);
            setCaixa({ k, x: (w - LARGURA * k) / 2, y: (h - ALTURA * k) / 2 });
        };
        medir();
        const ro = new ResizeObserver(medir);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    return { ref, caixa };
}

const TREMOR: Keyframe[] = [
    { transform: 'translate(0px, 0px)' },
    { transform: 'translate(-9px, 3px)' },
    { transform: 'translate(8px, -4px)' },
    { transform: 'translate(-6px, -2px)' },
    { transform: 'translate(5px, 3px)' },
    { transform: 'translate(-3px, 1px)' },
    { transform: 'translate(2px, -1px)' },
    { transform: 'translate(0px, 0px)' },
];
const PISCAR: Keyframe[] = [{ opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }];
const PISCAR_SUAVE: Keyframe[] = [{ opacity: 1 }, { opacity: 0.55 }, { opacity: 1 }];
const MERGULHO: Keyframe[] = [{ opacity: 1 }, { opacity: 0.7 }, { opacity: 1 }];

export interface EstagioProps {
    rotulo: string;
    reacoes: Reacoes | null;
    reduzir: boolean;
    alvos?: Alvos;
    focos?: Record<string, Foco>;
    /** Closes de objeto: chave casada com o texto do efeito {tipo: 'objeto'}. */
    objetos?: Record<string, ReactNode>;
    ambiente?: Ambiente;
    fundo?: string;
    /** Conteúdo SVG da cena, em coordenadas de 1280 × 800. */
    children: ReactNode;
    /** HTML por cima da cena, também em coordenadas do quadro (escala junto). */
    sobre?: ReactNode;
    /** HTML fora da escala (botões em px reais). */
    fora?: ReactNode;
    /** Escurece tudo no fim (fade para o editor ou para os créditos). */
    apagar?: string | null;
    /** Liga a câmera e a luz de emoção (desligue na 'ida'). */
    reagir?: boolean;
    raizRef?: React.Ref<HTMLDivElement>;
    /** Fundo calmo dos cartões "Quem foi": cena escurecida, deriva lenta. */
    calmo?: boolean;
}

export default function Estagio({
    rotulo,
    reacoes,
    reduzir,
    alvos,
    focos,
    objetos,
    ambiente = null,
    fundo = '#07090D',
    children,
    sobre,
    fora,
    apagar = null,
    reagir = true,
    raizRef,
    calmo = false,
}: EstagioProps) {
    const { ref, caixa } = useEscala();
    const camera = useRef<HTMLDivElement>(null);
    const balao = useRef<HTMLDivElement>(null);
    const somLigado = useSomLigado();

    // ruído de fundo da época (só toca se o jogador ligou o som)
    useEffect(() => {
        const pedido = (reacoes?.som && ambienteDoTexto(reacoes.som)) || ambiente;
        som.ambiente(pedido);
    }, [ambiente, reacoes?.som, somLigado]);
    useEffect(() => () => som.ambiente(null), []);

    // efeitos de um disparo só: tremer, piscar, interjeição, som
    const chave = reacoes?.chave ?? 0;
    useEffect(() => {
        if (!reacoes) return;
        const mapa = alvos?.mapa.current;
        const achar = (valor: string, padrao: string) => {
            const nome = casar(valor, mapa ? [...mapa.keys()] : []);
            return (nome && mapa?.get(nome)) || (padrao === 'camera' ? camera.current : mapa?.get(padrao)) || camera.current;
        };
        const deixas: Deixa[] = [];
        if (reacoes.tremer) {
            const el = achar(reacoes.tremer, 'camera');
            el?.animate(reduzir ? MERGULHO : TREMOR, { duration: reduzir ? 500 : 520, easing: 'ease-out' });
            deixas.push('tremor');
        }
        if (reacoes.piscar) {
            const el = achar(reacoes.piscar, 'tela');
            el?.animate(reduzir ? PISCAR_SUAVE : PISCAR, { duration: reduzir ? 900 : 1100, easing: 'ease-in-out' });
            deixas.push('piscar');
        }
        if (reacoes.interjeicao) {
            balao.current?.animate(
                reduzir
                    ? [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
                    : [
                          { opacity: 0, transform: 'translate(-50%, 20px) scale(0.4) rotate(-8deg)' },
                          { opacity: 1, transform: 'translate(-50%, 0) scale(1.15) rotate(3deg)', offset: 0.12 },
                          { opacity: 1, transform: 'translate(-50%, 0) scale(1) rotate(0deg)', offset: 0.22 },
                          { opacity: 1, transform: 'translate(-50%, 0) scale(1) rotate(0deg)', offset: 0.8 },
                          { opacity: 0, transform: 'translate(-50%, -16px) scale(0.96)' },
                      ],
                { duration: 1800, easing: 'ease-out', fill: 'both' },
            );
            deixas.push('interjeicao');
        }
        if (reacoes.objeto) deixas.push('objeto');
        if (reacoes.som) {
            const d = deixaDoTexto(reacoes.som);
            if (d) deixas.push(d);
        }
        deixas.forEach((d, i) => window.setTimeout(() => som.tocar(d), i * 140));
    }, [chave]);

    // câmera: zoom e câmera viram um foco persistente enquanto o nó estiver na tela
    const pedidoFoco = reagir ? (reacoes?.zoom ?? reacoes?.camera ?? null) : null;
    const nomeFoco = focos ? casar(pedidoFoco, Object.keys(focos)) : null;
    const foco: Foco = nomeFoco && focos ? focos[nomeFoco] : pedidoFoco ? { x: 640, y: 380, s: 1.18 } : { x: 640, y: 400, s: 1 };
    const s = reduzir ? Math.min(foco.s, 1.6) : foco.s;
    const tx = Math.min(0, Math.max(LARGURA - LARGURA * s, LARGURA / 2 - foco.x * s));
    const ty = Math.min(0, Math.max(ALTURA - ALTURA * s, ALTURA / 2 - foco.y * s));

    const luz = luzDaEmocao(reagir ? (reacoes?.emocao ?? null) : null);
    const pausa = reagir && reacoes?.pausa && !/fade/.test(reacoes.pausa) ? 0.2 : 0;
    const objetoAtivo = reacoes?.objeto && objetos ? casar(reacoes.objeto, Object.keys(objetos)) : null;

    return (
        <div ref={ref} className="pp-palco" data-reduzir={reduzir ? '' : undefined} style={{ background: fundo }}>
            <div
                ref={raizRef}
                className="pp-quadro"
                style={{ transform: `translate(${caixa.x}px, ${caixa.y}px) scale(${caixa.k})` }}
            >
                <div
                    ref={camera}
                    className="pp-camera"
                    style={{ transform: `translate(${tx}px, ${ty}px) scale(${s})`, transitionDuration: reduzir ? '0ms' : undefined }}
                >
                    <div className={calmo ? 'pp-calmo' : 'pp-normal'}>
                    <svg
                        className="pp-cena"
                        role="img"
                        aria-label={rotulo}
                        viewBox={`0 0 ${LARGURA} ${ALTURA}`}
                        width={LARGURA}
                        height={ALTURA}
                    >
                        {children}
                    </svg>
                    {sobre}
                    </div>
                </div>
                <div
                    className={'pp-luz' + (luz.alerta && !reduzir ? ' pp-alerta' : '')}
                    aria-hidden="true"
                    style={{ background: luz.tinta, opacity: luz.forca }}
                />
                <div className="pp-vinheta" aria-hidden="true" style={{ opacity: Math.min(0.85, luz.vinheta + pausa) }} />
                {objetos && (
                    <div className={'pp-close' + (objetoAtivo ? ' pp-close-ativo' : '')} aria-hidden={!objetoAtivo}>
                        {objetoAtivo ? <div key={chave} className="pp-close-objeto">{objetos[objetoAtivo]}</div> : null}
                    </div>
                )}
                <div ref={balao} className="pp-interjeicao" aria-hidden="true">
                    {reacoes?.interjeicao}
                </div>
                <div
                    className="pp-apagar"
                    aria-hidden="true"
                    style={{ opacity: apagar ? 1 : 0, background: apagar ?? 'transparent' }}
                />
            </div>
            {fora}
            <BotaoSom />
        </div>
    );
}

export function BotaoSom() {
    const ligado = useSomLigado();
    return (
        <button
            type="button"
            className="pp-botao pp-som"
            aria-pressed={ligado}
            onClick={som.alternar}
            title={ligado ? 'Desligar o som' : 'Ligar o som'}
        >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
                {ligado ? (
                    <path d="M16 8.5q2.5 3.5 0 7M18.5 6q4.5 6 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                ) : (
                    <path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                )}
            </svg>
            <span>{ligado ? 'Som ligado' : 'Sem som'}</span>
        </button>
    );
}
