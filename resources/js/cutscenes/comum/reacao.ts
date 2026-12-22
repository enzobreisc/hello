import { useEffect, useMemo, useRef, useState } from 'react';

import type { EfeitoDeNo, EventoDePalco } from '../palco';
import { somDoEfeito } from './somAbertura';

/** Ponto para onde a câmera olha (centro x, y no quadro 1280×800) e o zoom. */
export interface Alvo {
    x: number;
    y: number;
    s: number;
}

/** Como um palco traduz o texto livre dos efeitos (ex.: "na margem do caderno") para o seu cenário. */
export interface MapaDoPalco {
    alvos: Record<string, Alvo>;
    /** Palavra-chave do `valor` de zoom/câmera → nome do alvo. A primeira que casar vence. */
    palavras: Array<[RegExp, string]>;
    /** Id do falante → alvo (usado em "no rosto dela" e no leve enquadramento de quem fala). */
    falantes: Record<string, string>;
    /** Palavra-chave do `valor` de um efeito `objeto` → id do objeto que o palco sabe mostrar. */
    objetos: Array<[RegExp, string]>;
}

export const GERAL: Alvo = { x: 640, y: 400, s: 1 };

export type Luz = 'neutra' | 'quente' | 'fria' | 'tensa' | 'escura' | 'suave';

/** A emoção de quem fala muda a luz da sala. */
export function luzDaEmocao(emocao: string | null): Luz {
    switch (emocao) {
        case 'panico':
        case 'irritado':
            return 'tensa';
        case 'alegre':
        case 'animado':
        case 'empolgado':
        case 'orgulhoso':
        case 'brincalhao':
            return 'quente';
        case 'triste':
        case 'nostalgico':
        case 'cansado':
        case 'sonolento':
            return 'fria';
        case 'serio':
        case 'desconfiado':
        case 'preocupado':
            return 'escura';
        case 'sincero':
        case 'aliviado':
        case 'pensativo':
            return 'suave';
        default:
            return 'neutra';
    }
}

export interface Reacao {
    no: string | null;
    falante: string | null;
    emocao: string | null;
    acao: string | null;
    camera: Alvo;
    luz: Luz;
    /** Muda a cada nó com `tremer`; o quadro anima quando muda. */
    tremer: string | null;
    piscar: string | null;
    interjeicao: { texto: string; chave: string } | null;
    objeto: string | null;
    /** Nó com efeito `tela` (fusão, passagem de tempo dentro da cena). */
    fusao: string | null;
    /** Todos os falantes que já apareceram nesta cena, na ordem. */
    vistos: string[];
}

const valoresDe = (efeitos: EfeitoDeNo[], tipo: EfeitoDeNo['tipo']) => efeitos.filter((e) => e.tipo === tipo).map((e) => e.valor);

function alvoPorTexto(mapa: MapaDoPalco, valor: string): Alvo | null {
    for (const [re, nome] of mapa.palavras) {
        if (re.test(valor)) {
            const a = mapa.alvos[nome];
            if (a) return a;
        }
    }
    return null;
}

/** Converte o último evento do diálogo no estado visual do palco. Cada efeito dispara uma vez por nó. */
export function useReacao(evento: EventoDePalco | null, mapa: MapaDoPalco): Reacao {
    const [vistos, setVistos] = useState<string[]>([]);
    const tocados = useRef<string | null>(null);

    const no = evento?.no ?? null;
    const falante = evento?.falante ?? null;

    useEffect(() => {
        if (falante && falante !== 'narracao' && falante !== 'voce') {
            setVistos((v) => (v.includes(falante) ? v : [...v, falante]));
        }
    }, [falante, no]);

    // Som do nó: só uma vez por nó, e só se o jogador ligou o som.
    useEffect(() => {
        if (!evento || tocados.current === evento.no) return;
        tocados.current = evento.no;
        valoresDe(evento.efeitos, 'som').forEach(somDoEfeito);
    }, [evento]);

    return useMemo<Reacao>(() => {
        const efeitos = evento?.efeitos ?? [];
        const zooms = [...valoresDe(efeitos, 'zoom'), ...valoresDe(efeitos, 'camera')];
        let camera: Alvo = mapa.alvos.geral ?? GERAL;
        const alvoFalante = falante ? mapa.alvos[mapa.falantes[falante] ?? ''] : undefined;
        if (zooms.length > 0) {
            const v = zooms.join(' ');
            const porTexto = alvoPorTexto(mapa, v);
            if (/rosto/.test(v) && alvoFalante) {
                camera = { ...alvoFalante, s: Math.max(alvoFalante.s, 1.7) };
            } else if (porTexto) {
                camera = porTexto;
            } else if (alvoFalante) {
                camera = { ...alvoFalante, s: Math.max(alvoFalante.s, 1.45) };
            } else {
                camera = { ...camera, s: camera.s * 1.25 };
            }
        } else if (alvoFalante) {
            // Respiro de câmera: um passo pequeno na direção de quem fala.
            const g = mapa.alvos.geral ?? GERAL;
            camera = { x: g.x + (alvoFalante.x - g.x) * 0.18, y: g.y + (alvoFalante.y - g.y) * 0.12, s: g.s * 1.05 };
        }

        const objetoValor = valoresDe(efeitos, 'objeto')[0];
        let objeto: string | null = null;
        if (objetoValor) {
            objeto = mapa.objetos.find(([re]) => re.test(objetoValor))?.[1] ?? null;
        }
        const inter = valoresDe(efeitos, 'interjeicao')[0];

        return {
            no,
            falante,
            emocao: evento?.emocao ?? null,
            acao: evento?.acao ?? null,
            camera,
            luz: luzDaEmocao(evento?.emocao ?? null),
            tremer: valoresDe(efeitos, 'tremer').length > 0 ? no : null,
            piscar: valoresDe(efeitos, 'piscar').length > 0 ? no : null,
            interjeicao: inter && no ? { texto: inter, chave: no } : null,
            objeto,
            fusao: valoresDe(efeitos, 'tela').length > 0 ? no : null,
            vistos,
        };
    }, [evento, mapa, falante, no, vistos]);
}
