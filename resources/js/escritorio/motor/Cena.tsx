import type { ComponentType, KeyboardEvent } from 'react';

import type { EscritorioDoServidor, ObjetoDoEscritorio } from '../tipos';
import { recorteQueSegue } from './camera';
import { vizinhoNaDirecao } from './teclado';
import type { Direcao } from './teclado';

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

export interface PacoteDaCena {
    /** `jogador` é o nome do jogador (só a arte que desenha nome, como o crachá de 2000, usa). */
    Cenario: ComponentType<{ epoca: 'jan' | 'mar' | 'dez'; feitas: number; jogador?: string }>;
    /** `variante` é o que `varianteDoDev` do pacote devolve: a arte da época escolhe o sprite (sentado, de pé...). */
    Dev: ComponentType<{ variante?: string }>;
}

export interface EstadoDeObjeto {
    naoLidas: number;
    /** O objeto tem o contorno e a pílula de rótulo à vista (os mais perto do dev e os que têm novidade). */
    destacado: boolean;
    /** Texto de estado dito pelo leitor de tela: "Trancada, 2 de 5", "Aberta". */
    estado: string | null;
}

const SETAS: Record<string, Direcao> = { ArrowLeft: 'esquerda', ArrowRight: 'direita', ArrowUp: 'cima', ArrowDown: 'baixo' };

/**
 * A cena: o desenho em SVG (decorativo), o dev que anda e, por cima, um botão de verdade para cada objeto, posicionado
 * em porcentagem. No celular a cena é vista por um recorte mais estreito que segue o dev.
 */
export default function Cena({
    conteudo,
    pacote,
    epoca,
    feitas,
    objetos,
    estados,
    devRef,
    devX,
    variante,
    jogador,
    celular,
    reduzirMovimento,
    caminhando,
    rotulo,
    selecionado,
    aoAtivar,
    aoFocar,
    refDosObjetos,
}: {
    conteudo: EscritorioDoServidor;
    pacote: PacoteDaCena;
    epoca: 'jan' | 'mar' | 'dez';
    feitas: number;
    objetos: ObjetoDoEscritorio[];
    estados: Record<string, EstadoDeObjeto>;
    devRef: (el: SVGGElement | null) => void;
    devX: number;
    variante?: string;
    jogador?: string;
    celular: boolean;
    reduzirMovimento: boolean;
    caminhando: boolean;
    rotulo: string;
    selecionado: string | null;
    aoAtivar: (o: ObjetoDoEscritorio) => void;
    aoFocar: (id: string) => void;
    refDosObjetos: (id: string, el: HTMLButtonElement | null) => void;
}) {
    const { largura, altura, recorte_celular: recorte } = conteudo.cena;
    const { Cenario, Dev } = pacote;
    // No celular, o "mundo" é mais largo que a tela (largura/recorte vezes) e desliza para manter o dev à vista.
    const escala = celular ? largura / recorte : 1;
    const esquerda = celular ? recorteQueSegue(devX, largura, recorte) : 0;

    const aoTeclar = (e: KeyboardEvent<HTMLDivElement>) => {
        const direcao = SETAS[e.key];
        const alvo = (e.target as HTMLElement).closest<HTMLElement>('[data-objeto]');
        if (!direcao || !alvo || e.altKey || e.ctrlKey || e.metaKey) return;
        const vizinho = vizinhoNaDirecao(objetos, alvo.dataset.objeto ?? null, direcao);
        e.preventDefault();
        if (vizinho) document.querySelector<HTMLElement>(`[data-objeto="${vizinho.id}"]`)?.focus({ preventScroll: true });
    };

    return (
        <div className="esc-recorte" data-celular={celular || undefined}>
            <div
                className="esc-mundo"
                role="group"
                aria-label={rotulo}
                data-movimento={reduzirMovimento ? 'fade' : 'cheio'}
                data-caminhando={caminhando || undefined}
                style={{ width: `${escala * 100}%`, left: `${-(esquerda / largura) * escala * 100}%`, aspectRatio: `${largura} / ${altura}` }}
                onKeyDown={aoTeclar}
            >
                <svg className="esc-arte" viewBox={`0 0 ${largura} ${altura}`} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
                    <Cenario epoca={epoca} feitas={feitas} jogador={jogador} />
                    <g ref={devRef} className="esc-dev">
                        <Dev variante={variante} />
                    </g>
                </svg>
                {objetos.map((o) => {
                    const e = estados[o.id] ?? { naoLidas: 0, destacado: false, estado: null };
                    const ehNpc = o.tipo === 'npc';
                    const nome = [o.rotulo, o.descricao, e.estado, e.naoLidas > 0 ? (e.naoLidas === 1 ? '1 mensagem nova.' : `${e.naoLidas} mensagens novas.`) : null].filter(Boolean).join('. ').replace(/\.\./g, '.');
                    return (
                        <button
                            key={o.id}
                            ref={(el) => refDosObjetos(o.id, el)}
                            type="button"
                            className="esc-obj"
                            data-objeto={o.id}
                            data-tipo={o.tipo}
                            data-destacado={e.destacado || ehNpc || undefined}
                            data-selecionado={selecionado === o.id || undefined}
                            data-novo={e.naoLidas > 0 || undefined}
                            aria-label={nome}
                            aria-keyshortcuts={o.atalho ? String(o.atalho) : undefined}
                            style={{ left: pct(o.area.x, largura), top: pct(o.area.y, altura), width: pct(o.area.w, largura), height: pct(o.area.h, altura) }}
                            onClick={() => aoAtivar(o)}
                            onFocus={() => aoFocar(o.id)}
                        >
                            <span className="esc-pilula" aria-hidden="true">
                                {o.atalho && !ehNpc ? <kbd>{o.atalho}</kbd> : null}
                                {o.rotulo}
                            </span>
                            {e.naoLidas > 0 && (
                                <span className="esc-novo" aria-hidden="true">
                                    novo
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
