import { useMemo, useRef } from 'react';

import type { EfeitoDeNo, EventoDePalco } from '../palco';
import { normalizar } from './somFinal';

/** O que o palco precisa saber do nó atual, já mastigado. */
export interface Reacoes {
    /** Muda a cada nó novo: chave para reiniciar animações de efeito. */
    chave: number;
    no: string | null;
    falante: string | null;
    emocao: string | null;
    acao: string | null;
    tremer: string | null;
    piscar: string | null;
    zoom: string | null;
    camera: string | null;
    objeto: string | null;
    tela: string | null;
    interjeicao: string | null;
    pausa: string | null;
    som: string | null;
    efeitos: EfeitoDeNo[];
}

const VAZIO: Omit<Reacoes, 'chave'> = {
    no: null,
    falante: null,
    emocao: null,
    acao: null,
    tremer: null,
    piscar: null,
    zoom: null,
    camera: null,
    objeto: null,
    tela: null,
    interjeicao: null,
    pausa: null,
    som: null,
    efeitos: [],
};

export function useReacoes(evento: EventoDePalco | null): Reacoes {
    const contador = useRef(0);
    const ultimo = useRef<EventoDePalco | null>(null);
    return useMemo(() => {
        if (evento !== ultimo.current) {
            ultimo.current = evento;
            contador.current += 1;
        }
        if (!evento) return { ...VAZIO, chave: contador.current };
        const de = (tipo: EfeitoDeNo['tipo']) => evento.efeitos.find((e) => e.tipo === tipo)?.valor ?? null;
        return {
            chave: contador.current,
            no: evento.no,
            falante: evento.falante,
            emocao: evento.emocao,
            acao: evento.acao,
            tremer: de('tremer'),
            piscar: de('piscar'),
            zoom: de('zoom'),
            camera: de('camera'),
            objeto: de('objeto'),
            tela: de('tela'),
            interjeicao: de('interjeicao'),
            pausa: de('pausa'),
            som: de('som'),
            efeitos: evento.efeitos,
        };
    }, [evento]);
}

/**
 * Acha a chave cujo texto aparece no valor do efeito ("a cadeira giratória" -> "cadeira").
 * Se várias casam, vence a mais longa ("relógio na tela" ganha de "tela").
 */
export function casar<T extends string>(valor: string | null, chaves: readonly T[]): T | null {
    if (!valor) return null;
    const v = normalizar(valor);
    let melhor: T | null = null;
    for (const c of chaves) if (v.includes(normalizar(c)) && (!melhor || c.length > melhor.length)) melhor = c;
    return melhor;
}

/** Iluminação por emoção do falante: tinta por cima da cena, vinheta e brilho. */
export interface Luz {
    tinta: string;
    forca: number;
    vinheta: number;
    alerta: boolean;
}

export function luzDaEmocao(emocao: string | null): Luz {
    switch (emocao) {
        case 'panico':
            return { tinta: '#8C1D1D', forca: 0.22, vinheta: 0.55, alerta: true };
        case 'irritado':
            return { tinta: '#B8462E', forca: 0.16, vinheta: 0.35, alerta: false };
        case 'preocupado':
        case 'desconfiado':
            return { tinta: '#2A3A6A', forca: 0.2, vinheta: 0.38, alerta: false };
        case 'serio':
            return { tinta: '#1C2340', forca: 0.16, vinheta: 0.32, alerta: false };
        case 'pensativo':
            return { tinta: '#33305A', forca: 0.16, vinheta: 0.34, alerta: false };
        case 'cansado':
        case 'sonolento':
            return { tinta: '#3A3848', forca: 0.24, vinheta: 0.3, alerta: false };
        case 'triste':
            return { tinta: '#26304A', forca: 0.26, vinheta: 0.42, alerta: false };
        case 'sincero':
        case 'nostalgico':
        case 'aliviado':
            return { tinta: '#FFB23E', forca: 0.14, vinheta: 0.4, alerta: false };
        case 'alegre':
        case 'animado':
        case 'empolgado':
        case 'orgulhoso':
            return { tinta: '#FFD08A', forca: 0.1, vinheta: 0.08, alerta: false };
        case 'surpreso':
            return { tinta: '#FFFFFF', forca: 0.08, vinheta: 0.12, alerta: false };
        case 'envergonhado':
        case 'constrangido':
            return { tinta: '#E57A8A', forca: 0.1, vinheta: 0.25, alerta: false };
        default:
            return { tinta: '#000000', forca: 0, vinheta: 0.16, alerta: false };
    }
}

/** Efeitos de câmera e de cena que o palco põe por conta própria, por nó do roteiro. */
export type Direcao = Record<string, Partial<Pick<Reacoes, 'tremer' | 'piscar' | 'zoom' | 'camera' | 'objeto' | 'tela' | 'interjeicao' | 'pausa' | 'som'>>>;

/**
 * Junta a direção do palco às reações do nó. O roteiro manda: um efeito que o nó já
 * traz não é trocado. Serve aos roteiros sem efeitos (as pontes da versão 1).
 */
export function comDirecao(r: Reacoes, direcao: Direcao): Reacoes {
    const id = r.no?.split('#')[0];
    const extra = id ? direcao[id] : undefined;
    if (!extra) return r;
    const saida = { ...r };
    for (const [k, v] of Object.entries(extra) as Array<[keyof typeof extra, string]>) {
        if (saida[k] == null) saida[k] = v;
    }
    return saida;
}
