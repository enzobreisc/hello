import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import type { EscritorioDoServidor } from '../tipos';
import { caminhoMaisCurto, comprimento, construirGrafo, duracaoDaCaminhada, pontosDoCaminho, posicaoNoCaminho, suavizar } from './grafo';
import type { Ponto } from './grafo';

const CHAVE = (fase: number) => `hello:escritorio:${fase}`;

/** A posição guardada neste navegador: só o id do waypoint, e só vale se ele ainda existe. O servidor nunca recebe posição. */
export function lerPosicao(conteudo: EscritorioDoServidor): string | null {
    try {
        const id = window.localStorage.getItem(CHAVE(conteudo.fase));
        return id !== null && conteudo.waypoints.some((w) => w.id === id) ? id : null;
    } catch {
        return null;
    }
}

function guardarPosicao(fase: number, id: string): void {
    try {
        window.localStorage.setItem(CHAVE(fase), id);
    } catch {
        // Sem armazenamento (modo privado): a posição só vive nesta visita.
    }
}

export interface OpcoesDeIda {
    /** Roda quando o dev chega, ou na hora, se a caminhada foi cancelada por outro toque. */
    aoChegar?: () => void;
    /** O que o leitor de tela ouve na chegada. */
    anuncio?: string;
}

/**
 * O estado do escritório: onde o dev está, a caminhada entre waypoints e o que o leitor de tela ouve. O dev anda até
 * 800 ms; um segundo toque cancela e chega na hora; com `prefers-reduced-motion` ele já aparece no destino. Os objetos,
 * a lista "Aqui perto" e a câmera leem o mesmo `no`, então a cena e a lista não podem divergir.
 */
export function useEscritorio(conteudo: EscritorioDoServidor, reduzirMovimento: boolean) {
    const grafo = useMemo(() => construirGrafo(conteudo.waypoints, conteudo.ligacoes), [conteudo]);
    const ancora = conteudo.dev.ancora;
    const [no, setNo] = useState<string>(() => lerPosicao(conteudo) ?? conteudo.dev.inicio);
    const [destino, setDestino] = useState<string | null>(null);
    const [anuncio, setAnuncio] = useState('');
    const devEl = useRef<SVGGElement | null>(null);
    const noRef = useRef(no);
    const animacao = useRef<{ quadro: number; destino: string; fim: () => void } | null>(null);
    const [pos, setPos] = useState<Ponto>(() => grafo.pontos.get(no) ?? { x: ancora[0], y: ancora[1] });

    const colocar = useCallback(
        (p: Ponto) => {
            devEl.current?.setAttribute('transform', `translate(${p.x - ancora[0]} ${p.y - ancora[1]})`);
        },
        [ancora],
    );

    // O desenho do dev pode montar depois do hook (o pacote da época desce sob demanda): quando ele aparece, já nasce no waypoint.
    const devRef = useCallback(
        (el: SVGGElement | null) => {
            devEl.current = el;
            const p = grafo.pontos.get(noRef.current);
            if (el && p) colocar(p);
        },
        [grafo, colocar],
    );

    // O dev em repouso fica no waypoint (a caminhada mexe no atributo direto, sem renderizar a cada quadro).
    useLayoutEffect(() => {
        const p = grafo.pontos.get(no);
        if (p) {
            colocar(p);
            setPos(p);
        }
    }, [no, grafo, colocar]);

    const cancelar = useCallback(() => {
        if (animacao.current) {
            cancelAnimationFrame(animacao.current.quadro);
            animacao.current = null;
        }
    }, []);

    useEffect(() => cancelar, [cancelar]);

    const chegar = useCallback(
        (id: string, opcoes?: OpcoesDeIda) => {
            cancelar();
            noRef.current = id;
            setNo(id);
            setDestino(null);
            const p = grafo.pontos.get(id);
            if (p) colocar(p);
            guardarPosicao(conteudo.fase, id);
            if (opcoes?.anuncio) setAnuncio(opcoes.anuncio);
            opcoes?.aoChegar?.();
        },
        [cancelar, colocar, grafo, conteudo.fase],
    );

    /** Leva o dev ao waypoint `para`. Com uma caminhada em andamento, cancela e chega já (o "segundo toque"). */
    const irPara = useCallback(
        (para: string, opcoes?: OpcoesDeIda) => {
            if (!grafo.pontos.has(para)) return;
            const andando = animacao.current !== null;
            if (andando) {
                // O segundo toque: a caminhada acaba e o objeto abre na hora.
                chegar(para, opcoes);
                return;
            }
            if (reduzirMovimento || noRef.current === para) {
                chegar(para, opcoes);
                return;
            }
            const ids = caminhoMaisCurto(grafo, noRef.current, para);
            if (ids.length === 0) {
                // Sem caminho no grafo (o contrato não deixa, mas o dado vem de fora): vai direto.
                chegar(para, opcoes);
                return;
            }
            const pontos = pontosDoCaminho(grafo, ids);
            const duracao = duracaoDaCaminhada(comprimento(pontos));
            const inicio = performance.now();
            setDestino(para);

            const passo = () => {
                const t = (performance.now() - inicio) / duracao;
                if (t >= 1) {
                    chegar(para, opcoes);
                    return;
                }
                colocar(posicaoNoCaminho(pontos, suavizar(t)));
                if (animacao.current) animacao.current.quadro = requestAnimationFrame(passo);
            };
            animacao.current = { quadro: 0, destino: para, fim: () => chegar(para, opcoes) };
            animacao.current.quadro = requestAnimationFrame(passo);
        },
        [grafo, reduzirMovimento, chegar, colocar],
    );

    return {
        grafo,
        /** O waypoint onde o dev está (ou de onde partiu, durante a caminhada). */
        no,
        /** Onde o dev está em unidades de cena (a câmera do celular segue isto). */
        pos,
        /** O waypoint para onde ele anda agora; null parado. */
        destino,
        caminhando: destino !== null,
        devRef,
        irPara,
        anuncio,
        anunciar: setAnuncio,
    };
}

export type EstadoDoEscritorio = ReturnType<typeof useEscritorio>;
