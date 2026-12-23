import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import '../../tema/fontes.css';
import { apertar, Elenco, focoDoPlano, distribuir, pontosNoQuadro, useConversa, type Lugares, type PontoNaTela } from './conversa';
import './estagio.css';

// Luz da hora e paralaxe: pacote à parte, pedido só quando o movimento não está reduzido.
const EfeitosDeCena = lazy(() => import('./efeitos/EfeitosDeCena'));
import { casar, luzDaEmocao, type Reacoes } from './reacoes';
import { useSomLigado } from './som';
import { ambienteDoTexto, deixaDoTexto, som, type Ambiente, type Deixa } from './somFinal';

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

/**
 * Escala de "cobrir": o quadro de 1280 × 800 preenche o espaço do palco, cortando as sobras.
 * Com `noTopo` (cenas de fala), o corte sai da parte de baixo, onde fica a caixa de fala, e o alto do cenário
 * (molduras, quadros, relógio) nunca se perde em telas largas; na 'ida' o corte é igual em cima e embaixo.
 */
function useEscala(noTopo: boolean) {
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
            setCaixa({ k, x: (w - LARGURA * k) / 2, y: noTopo ? 0 : (h - ALTURA * k) / 2 });
        };
        medir();
        const ro = new ResizeObserver(medir);
        ro.observe(el);
        return () => ro.disconnect();
    }, [noTopo]);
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
    /**
     * Onde as pessoas da conversa ficam no quadro. Com isto, o palco desenha os retratos dentro da
     * própria câmera, segue o plano pedido pelo motor e diz a ele onde prender o balão.
     */
    lugares?: Lugares;
    /** SVG por cima das pessoas da conversa (o dev de costas, a borda da mesa), em coordenadas do quadro. */
    frente?: ReactNode;
    /** A hora da cena (0 a 24): tinge a luz do cenário. Desligada com movimento reduzido, como a paralaxe. */
    hora?: number | null;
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
    lugares: lugaresDoPalco,
    hora = null,
    frente,
}: EstagioProps) {
    const { ref, caixa } = useEscala(reagir);
    // em tela mais quadrada, o corte dos lados não pode levar a cabeça de ninguém
    const corte = caixa.k > 0 ? Math.max(0, -caixa.x / caixa.k) : 0;
    const lugares = useMemo(() => (lugaresDoPalco ? apertar(lugaresDoPalco, corte) : undefined), [lugaresDoPalco, Math.round(corte)]);
    const conversa = useConversa();
    const emConversa = !!(lugares && conversa && reagir && !calmo);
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
    // na conversa, um efeito de câmera que só nomeia o plano ("plano de reação") é do motor, não do cenário
    const cameraDoPlano = emConversa && reacoes?.camera && /rea[cç][aã]o|frente a frente|lado a lado|ombro|plano (aberto|geral)/i.test(reacoes.camera);
    const pedidoFoco = reagir ? (reacoes?.zoom ?? (cameraDoPlano ? null : reacoes?.camera) ?? null) : null;
    const nomeFoco = focos ? casar(pedidoFoco, Object.keys(focos)) : null;
    // sem pedido do roteiro, a câmera segue o plano da conversa (dupla, reação, tela...)
    const ondeEsta = emConversa && lugares ? distribuir(conversa!.atores, lugares) : {};
    const doPlano = emConversa && lugares && !pedidoFoco ? focoDoPlano(conversa!.plano, conversa!.alvos, ondeEsta, lugares) : null;
    const foco: Foco = nomeFoco && focos ? focos[nomeFoco] : pedidoFoco ? { x: 640, y: 380, s: 1.18 } : (doPlano ?? { x: 640, y: 400, s: 1 });
    const s = reduzir ? Math.min(foco.s, 1.6) : foco.s;
    const tx = Math.min(0, Math.max(LARGURA - LARGURA * s, LARGURA / 2 - foco.x * s));
    const ty = Math.min(0, Math.max(ALTURA - ALTURA * s, ALTURA / 2 - foco.y * s));
    // paralaxe: as pessoas, mais perto da lente, andam um pouco mais que o cenário quando a câmera anda
    const px = reduzir ? 0 : (640 - foco.x) * 0.05 * (s - 1) * 4;
    const py = reduzir ? 0 : (400 - foco.y) * 0.03 * (s - 1) * 4;

    // devolve ao motor onde cada um ficou na tela, para o balão
    const publicar = conversa?.publicar;
    const chaveAtores = emConversa ? conversa!.atores.map((a) => a.id).join('|') : '';
    useLayoutEffect(() => {
        if (!publicar) return;
        if (!emConversa || !lugares) {
            publicar(null);
            return;
        }
        const el = ref.current;
        const w = el?.clientWidth ?? 0;
        const h = el?.clientHeight ?? 0;
        const pontos: Record<string, PontoNaTela> = {};
        for (const [id, p] of Object.entries(pontosNoQuadro(conversa!.atores, lugares))) {
            const ator = id !== 'hello' && id !== 'voce';
            const qx = tx + s * p.x + (ator ? px : 0);
            const qy = ty + s * p.y + (ator ? py : 0);
            pontos[id] = { ...p, x: caixa.x + caixa.k * qx, y: caixa.y + caixa.k * qy };
        }
        publicar({ largura: w, altura: h, pontos });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [publicar, emConversa, lugares, chaveAtores, caixa.k, caixa.x, caixa.y, tx, ty, s, px, py]);
    useLayoutEffect(() => () => publicar?.(null), [publicar]);

    // a interjeição sai da cabeça de quem fala (ou da tela, quando é o Hello)
    const pontoDoFalante = emConversa && lugares && conversa ? pontosNoQuadro(conversa.atores, lugares)[conversa.plano === 'tela' ? 'hello' : conversa.falante] : undefined;
    const estiloInterjeicao = pontoDoFalante
        ? { left: Math.min(1180, Math.max(100, tx + s * pontoDoFalante.x)), top: Math.max(24, ty + s * pontoDoFalante.y - 170) }
        : undefined;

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
                    {emConversa && lugares ? (
                        <div className="pp-elenco" style={{ transform: `translate(${px}px, ${py}px)`, transitionDuration: reduzir ? '0ms' : undefined }}>
                            <Elenco lugares={lugares} />
                        </div>
                    ) : null}
                    {frente ? (
                        <svg className="pp-frente" aria-hidden="true" viewBox={`0 0 ${LARGURA} ${ALTURA}`} width={LARGURA} height={ALTURA}>
                            {frente}
                        </svg>
                    ) : null}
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
                <div ref={balao} className="pp-interjeicao" aria-hidden="true" data-preso={estiloInterjeicao ? '' : undefined} style={estiloInterjeicao}>
                    {reacoes?.interjeicao}
                </div>
                {!reduzir && reagir ? (
                    <Suspense fallback={null}>
                        <EfeitosDeCena palco={ref} hora={hora} />
                    </Suspense>
                ) : null}
                <div
                    className="pp-apagar"
                    aria-hidden="true"
                    style={{ opacity: apagar ? 1 : 0, background: apagar ?? 'transparent' }}
                />
            </div>
            {fora}
        </div>
    );
}

