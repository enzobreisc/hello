/**
 * Conversa em cena: o motor de diálogo (dialogos/Dialogo.tsx) decide o plano e quem está em cena;
 * o palco diz onde cada pessoa fica e desenha os retratos dentro da própria câmera, para que eles
 * andem, tremam e aproximem junto com o cenário. De volta, o palco publica onde cada um ficou
 * na tela, e o motor prende o balão em quem fala.
 *
 * Um palco sem `lugares` não usa nada disto: o motor volta para a caixa de fala de baixo.
 */
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties } from 'react';

import type { AtorDaCena, Enquadramento, Plano } from '../../dialogos/enquadramento';
import Retrato from '../../dialogos/retratos/Retrato';
import './conversa.css';
import type { Foco } from './Estagio';

export type { Plano };

/** Um lugar no quadro de 1280 × 800: `x` é o centro do busto, `y` a linha onde ele some (o tampo da mesa). */
export interface Lugar {
    x: number;
    y: number;
    /** Altura do retrato no quadro (padrão 380). */
    altura?: number;
}

/** Onde cada coisa fica, no quadro. `hello` é a tela do PC; `voce`, o seu ombro (se o palco o desenha). */
export interface Lugares {
    esquerda: Lugar;
    direita: Lugar;
    /** Onde o balão do Hello encosta na tela do PC, e de que lado da tela ele abre. */
    hello: { x: number; y: number; lado?: 'esquerda' | 'direita'; foco?: { x: number; y: number; s?: number } };
    /** Outro ponto da tela do PC, do outro lado: o balão do Hello vai para lá quando o lado dele tem gente. */
    helloAlt?: { x: number; y: number; lado: 'esquerda' | 'direita' };
    /** Com gente dos dois lados: ponto embaixo da tela do PC, e o balão desce sobre a bancada. */
    helloCheio?: { x: number; y: number };
    voce?: { x: number; y: number };
    /** Lado preferido de cada pessoa ("a Dalva fica do lado da janela"). */
    preferidos?: Record<string, 'esquerda' | 'direita'>;
}

/** Ponto na tela (px, relativo ao palco) onde o balão de cada um encosta. */
export interface PontoNaTela {
    x: number;
    y: number;
    /** Para que lado o balão abre a partir do ponto ('centro': para cima). */
    abre: 'esquerda' | 'direita' | 'centro';
    /** O balão desce a partir do ponto (o rabo fica em cima), em vez de subir. */
    abaixo?: boolean;
}

export interface Projecao {
    largura: number;
    altura: number;
    pontos: Record<string, PontoNaTela>;
}

export interface Conversa extends Enquadramento {
    /** A fala está sendo digitada: a boca de quem fala mexe. */
    falando: boolean;
    reduzir: boolean;
    /** O palco devolve onde cada um ficou na tela (ou null ao sair). */
    publicar(p: Projecao | null): void;
}

export const ContextoDaConversa = createContext<Conversa | null>(null);

export function useConversa() {
    return useContext(ContextoDaConversa);
}

const ALTURA = 380;

/** Em que lugar cada ator fica: o lado preferido, senão a ordem de entrada. */
export function distribuir(atores: readonly AtorDaCena[], lugares: Lugares): Record<string, 'esquerda' | 'direita'> {
    const lado: Record<string, 'esquerda' | 'direita'> = {};
    const pref = lugares.preferidos ?? {};
    if (atores.length === 1) {
        lado[atores[0].id] = pref[atores[0].id] ?? 'esquerda';
        return lado;
    }
    const [a, b] = atores;
    if (!a || !b) return lado;
    if (pref[b.id] === 'esquerda' || pref[a.id] === 'direita') {
        lado[a.id] = 'direita';
        lado[b.id] = 'esquerda';
    } else {
        lado[a.id] = 'esquerda';
        lado[b.id] = 'direita';
    }
    return lado;
}

/** A cabeça de quem está num lugar: é para lá que o balão aponta. */
export function cabecaDe(l: Lugar) {
    const h = l.altura ?? ALTURA;
    return { x: l.x, y: l.y - h * 0.62 };
}

/** Para onde a câmera vai em cada plano. null = plano aberto do palco. */
export function focoDoPlano(plano: Plano, alvos: readonly string[], ondeEsta: Record<string, 'esquerda' | 'direita'>, lugares: Lugares): Foco | null {
    const ponto = (id: string) => {
        if (id === 'hello') return lugares.hello;
        const lado = ondeEsta[id];
        return lado ? cabecaDe(lugares[lado]) : null;
    };
    switch (plano) {
        case 'tela': {
            const f = lugares.hello.foco ?? lugares.hello;
            return { x: f.x, y: f.y, s: lugares.hello.foco?.s ?? 1.18 };
        }
        case 'fala': {
            const p = alvos[0] ? ponto(alvos[0]) : null;
            return p ? { x: p.x, y: p.y + 110, s: 1.14 } : null;
        }
        case 'reacao': {
            // em quem escuta, sem perder de vista quem fala (um terço do caminho até ele)
            const p = alvos[0] ? ponto(alvos[0]) : null;
            const q = alvos[1] ? ponto(alvos[1]) : null;
            if (!p) return null;
            const x = q ? p.x + (q.x - p.x) * 0.3 : p.x;
            return { x, y: p.y + 110, s: 1.16 };
        }
        case 'dupla': {
            const ps = alvos.map(ponto).filter((p): p is { x: number; y: number } => !!p);
            if (ps.length < 2) return null;
            const x = (ps[0].x + ps[1].x) / 2;
            const y = (ps[0].y + ps[1].y) / 2 + 160;
            // aproxima só o que cabe: as duas cabeças ficam dentro do quadro
            const s = Math.max(1, Math.min(1.08, 1180 / (Math.abs(ps[0].x - ps[1].x) + 420)));
            return { x, y, s };
        }
        case 'ombro': {
            const v = lugares.voce;
            const p = alvos[0] ? ponto(alvos[0]) : null;
            if (!v) return p ? { x: p.x, y: p.y + 140, s: 1.12 } : null;
            return { x: p ? (v.x * 0.55 + p.x * 0.45) : v.x, y: v.y - 120, s: 1.1 };
        }
        default:
            return null;
    }
}

type Fase = 'entra' | 'fica' | 'sai';

/** Mantém quem saiu de cena por um instante, para a saída ser vista. */
function usePresenca(atores: readonly AtorDaCena[], reduzir: boolean) {
    const [lista, setLista] = useState<Array<{ ator: AtorDaCena; fase: Fase }>>(() => atores.map((ator) => ({ ator, fase: 'fica' })));
    const timer = useRef<number | undefined>(undefined);
    const chave = atores.map((a) => a.id).join('|');
    const ultimos = useRef(atores);
    ultimos.current = atores;

    useEffect(() => {
        setLista((antes) => {
            const agora = ultimos.current;
            const ids = new Set(agora.map((a) => a.id));
            const ficam = agora.map((ator) => ({ ator, fase: (antes.some((x) => x.ator.id === ator.id && x.fase !== 'sai') ? 'fica' : 'entra') as Fase }));
            const saem = reduzir ? [] : antes.filter((x) => !ids.has(x.ator.id)).map((x) => ({ ...x, fase: 'sai' as Fase }));
            return [...saem, ...ficam];
        });
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setLista((l) => l.filter((x) => x.fase !== 'sai')), 520);
        return () => window.clearTimeout(timer.current);
    }, [chave, reduzir]);

    // a emoção e o olhar mudam sem refazer a entrada
    const porId = new Map(atores.map((a) => [a.id, a]));
    return lista.map((x) => ({ ...x, ator: porId.get(x.ator.id) ?? x.ator }));
}

/**
 * Os retratos em cena, em coordenadas do quadro (vá dentro da câmera do palco).
 * Quem fala fica aceso; quem escuta, um pouco na sombra, virado para quem fala.
 */
export function Elenco({ lugares }: { lugares: Lugares }) {
    const conversa = useConversa();
    const atores = conversa?.atores ?? [];
    const reduzir = conversa?.reduzir ?? false;
    const lista = usePresenca(atores, reduzir);
    if (!conversa) return null;
    const ondeEsta = distribuir(atores, lugares);
    const objeto = conversa.plano === 'objeto';

    return (
        <div className="cv-elenco" aria-hidden="true" data-plano={conversa.plano}>
            {lista.map(({ ator, fase }) => {
                const lado = ondeEsta[ator.id] ?? (fase === 'sai' ? 'esquerda' : 'esquerda');
                const lugar = lugares[lado];
                const h = lugar.altura ?? ALTURA;
                const fala = ator.id === conversa.falante;
                const alvoX = olharX(ator.olhaPara, lugar.x, ondeEsta, lugares);
                const olhar = alvoX === null ? 'frente' : alvoX > lugar.x ? 'direita' : 'esquerda';
                const estilo = {
                    left: lugar.x - h / 2,
                    top: lugar.y - h,
                    width: h,
                    height: h,
                    '--cv-giro': olhar === 'frente' ? '0deg' : olhar === 'direita' ? '9deg' : '-9deg',
                    '--cv-de': lado === 'esquerda' ? '-1' : '1',
                } as CSSProperties;
                return (
                    <div
                        key={ator.id}
                        className="cv-ator"
                        data-fase={fase}
                        data-lado={lado}
                        data-falando={fala || undefined}
                        data-afastado={objeto || undefined}
                        style={estilo}
                    >
                        <div className="cv-ator__corpo">
                            <Retrato
                                personagemId={ator.id}
                                nome={ator.nome}
                                cor={ator.cor}
                                emocao={ator.emocao}
                                falando={fala && conversa.falando}
                                tamanho={h}
                                enquadramento="cena"
                                olhar={olhar}
                            />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

function olharX(alvo: string | null, meuX: number, ondeEsta: Record<string, 'esquerda' | 'direita'>, lugares: Lugares): number | null {
    if (!alvo || alvo === 'voce') return null;
    if (alvo === 'hello') return lugares.hello.x === meuX ? null : lugares.hello.x;
    const lado = ondeEsta[alvo];
    return lado ? lugares[lado].x : null;
}

/** Ponto do balão de cada um, no quadro (antes da câmera). */
/**
 * Em telas mais estreitas que 16:10 (1024 × 768, por exemplo), o "cobrir" corta `corte` unidades de cada
 * lado do quadro. Quem está nos lados chega para dentro até a cabeça caber inteira, com uma folga.
 */
export function apertar(lugares: Lugares, corte: number): Lugares {
    if (corte <= 0) return lugares;
    const folga = 14;
    const dentro = (l: Lugar, lado: 'esquerda' | 'direita'): Lugar => {
        const meia = (l.altura ?? ALTURA) * 0.42;
        const x = lado === 'esquerda' ? Math.max(l.x, corte + folga + meia) : Math.min(l.x, 1280 - corte - folga - meia);
        return x === l.x ? l : { ...l, x };
    };
    const esquerda = dentro(lugares.esquerda, 'esquerda');
    const direita = dentro(lugares.direita, 'direita');
    return esquerda === lugares.esquerda && direita === lugares.direita ? lugares : { ...lugares, esquerda, direita };
}

export function pontosNoQuadro(atores: readonly AtorDaCena[], lugares: Lugares): Record<string, PontoNaTela> {
    const ondeEsta = distribuir(atores, lugares);
    const pontos: Record<string, PontoNaTela> = {
        hello: { x: lugares.hello.x, y: lugares.hello.y, abre: lugares.hello.lado ?? 'centro' },
    };
    // o balão do Hello não cobre o rosto de ninguém: se o lado dele tem gente e o outro não, troca
    const ocupado = (lado?: string) => Object.values(ondeEsta).includes(lado as 'esquerda');
    const alt = lugares.helloAlt;
    if (alt && ocupado(lugares.hello.lado) && !ocupado(alt.lado)) pontos.hello = { x: alt.x, y: alt.y, abre: alt.lado };
    else if (lugares.helloCheio && ocupado('esquerda') && ocupado('direita')) pontos.hello = { ...lugares.helloCheio, abre: 'centro', abaixo: true };
    for (const a of atores) {
        const lado = ondeEsta[a.id];
        if (!lado) continue;
        const l = lugares[lado];
        const c = cabecaDe(l);
        const h = l.altura ?? ALTURA;
        // o balão encosta do lado de dentro da cabeça (para o meio do quadro)
        pontos[a.id] = { x: c.x + (lado === 'esquerda' ? 1 : -1) * h * 0.2, y: c.y - h * 0.06, abre: lado === 'esquerda' ? 'direita' : 'esquerda' };
    }
    if (lugares.voce) pontos.voce = { ...lugares.voce, abre: 'centro' };
    return pontos;
}
