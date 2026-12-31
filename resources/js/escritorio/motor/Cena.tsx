import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ComponentType, KeyboardEvent } from "react";

import type { EscritorioDoServidor, ObjetoDoEscritorio } from "../tipos";
import { prenderNaJanela, visaoDoCelular } from "./camera";
import type { AlvoDaCamera } from "./camera";
import { vizinhoNaDirecao } from "./teclado";
import type { Direcao } from "./teclado";

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

export interface PacoteDaCena {
    /** `jogador` é o nome do jogador (só a arte que desenha nome, como o crachá de 2000, usa). */
    Cenario: ComponentType<{
        epoca: "jan" | "mar" | "dez";
        feitas: number;
        jogador?: string;
    }>;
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

const SETAS: Record<string, Direcao> = {
    ArrowLeft: "esquerda",
    ArrowRight: "direita",
    ArrowUp: "cima",
    ArrowDown: "baixo",
};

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
    devPonto,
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
    epoca: "jan" | "mar" | "dez";
    feitas: number;
    objetos: ObjetoDoEscritorio[];
    estados: Record<string, EstadoDeObjeto>;
    devRef: (el: SVGGElement | null) => void;
    /** Onde o dev está (ou vai estar, durante a caminhada), em unidades de cena: a câmera do celular segue isto. */
    devPonto: { x: number; y: number };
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
    const { largura, altura, recorte_celular: recorteCelular } = conteudo.cena;
    const { Cenario, Dev } = pacote;
    const { ancora, escala: escalaDoDevNoJson } = conteudo.dev;
    const escalaDoDev = escalaDoDevNoJson ?? 1;
    const recorteRef = useRef<HTMLDivElement>(null);
    const mundoRef = useRef<HTMLDivElement>(null);
    // O tamanho do recorte na tela (px). Sem layout (jsdom, antes da primeira medida) é null e a câmera usa só o CSS.
    const [medida, setMedida] = useState<{ w: number; h: number } | null>(null);
    const [focado, setFocado] = useState<string | null>(null);

    useLayoutEffect(() => {
        const el = recorteRef.current;
        if (!el) return;
        const ler = () => {
            const w = el.clientWidth;
            const h = el.clientHeight;
            setMedida((m) =>
                w > 0 && h > 0
                    ? m && m.w === w && m.h === h
                        ? m
                        : { w, h }
                    : null,
            );
        };
        ler();
        window.addEventListener("resize", ler);
        const olho =
            typeof ResizeObserver !== "undefined"
                ? new ResizeObserver(ler)
                : null;
        olho?.observe(el);
        return () => {
            window.removeEventListener("resize", ler);
            olho?.disconnect();
        };
    }, []);

    // No celular, o "mundo" é mais largo que a tela (largura/recorte vezes) e desliza para manter o dev à vista. A janela
    // tem a largura do recorte e a altura do que a tela mostra; no desktop ela é a cena inteira.
    const recorte = Math.min(recorteCelular, largura);
    const escala = celular ? largura / recorte : 1;
    const pxPorUnidade = medida ? medida.w / (celular ? recorte : largura) : 0;
    const janela = celular
        ? {
              largura: recorte,
              altura: medida ? medida.h / pxPorUnidade : altura,
          }
        : { largura, altura };
    const trecho = (
        o: ObjetoDoEscritorio | undefined,
        peso = 1,
    ): { x: AlvoDaCamera; y: AlvoDaCamera } | null =>
        o
            ? {
                  x: { de: o.area.x, ate: o.area.x + o.area.w, peso },
                  y: { de: o.area.y, ate: o.area.y + o.area.h, peso },
              }
            : null;
    const alvos = [
        trecho(
            objetos.find((o) => o.id === conteudo.porta.objeto),
            2,
        ),
        trecho(
            objetos.find((o) => o.tipo === "lembranca"),
            1,
        ),
    ].filter((t) => t !== null);
    const escolhido = trecho(
        objetos.find((o) => o.id === (focado ?? selecionado)),
    );
    const visao =
        celular && medida
            ? visaoDoCelular(
                  { largura, altura },
                  janela,
                  devPonto,
                  { x: alvos.map((t) => t.x), y: alvos.map((t) => t.y) },
                  escolhido && { x: escolhido.x, y: escolhido.y },
              )
            : {
                  esquerda: celular
                      ? Math.min(
                            Math.max(0, devPonto.x - recorte / 2),
                            largura - recorte,
                        )
                      : 0,
                  topo: 0,
              };

    // Os rótulos são presos à janela visível: nunca saem pela borda do recorte (a conta usa onde o mundo vai estar, não
    // onde ele está no meio da caminhada da câmera) e, se o objeto está todo fora da janela, o rótulo não aparece.
    useLayoutEffect(() => {
        const rec = recorteRef.current;
        const mundo = mundoRef.current;
        if (!rec || !mundo || !medida) return;
        const R = rec.getBoundingClientRect();
        const M = mundo.getBoundingClientRect();
        const ddx = -visao.esquerda * pxPorUnidade - (M.left - R.left);
        const ddy = -visao.topo * pxPorUnidade - (M.top - R.top);
        const deslocado = celular ? { x: ddx, y: ddy } : { x: 0, y: 0 };
        for (const botao of mundo.querySelectorAll<HTMLElement>(".esc-obj")) {
            const b = botao.getBoundingClientRect();
            const objeto = {
                left: b.left - R.left + deslocado.x,
                top: b.top - R.top + deslocado.y,
                w: b.width,
                h: b.height,
            };
            for (const peca of botao.querySelectorAll<HTMLElement>(
                ".esc-pilula, .esc-novo",
            )) {
                if (getComputedStyle(peca).display === "none") continue;
                const aplicadoX = Number(peca.dataset.dx ?? 0);
                const aplicadoY = Number(peca.dataset.dy ?? 0);
                const p = peca.getBoundingClientRect();
                const r = prenderNaJanela(
                    {
                        left: p.left - R.left - aplicadoX + deslocado.x,
                        top: p.top - R.top - aplicadoY + deslocado.y,
                        w: p.width,
                        h: p.height,
                    },
                    objeto,
                    { w: R.width, h: R.height },
                );
                peca.dataset.dx = String(r.dx);
                peca.dataset.dy = String(r.dy);
                peca.style.setProperty("--esc-dx", `${r.dx}px`);
                peca.style.setProperty("--esc-dy", `${r.dy}px`);
                botao.toggleAttribute("data-fora", r.fora);
            }
        }
    });

    // O foco do teclado (Tab, setas) não pode rolar o recorte: quem anda é a câmera, que já mostra o objeto focado.
    useEffect(() => {
        const el = recorteRef.current;
        if (!el) return;
        const voltar = () => {
            el.scrollLeft = 0;
            el.scrollTop = 0;
        };
        el.addEventListener("scroll", voltar);
        return () => el.removeEventListener("scroll", voltar);
    }, []);

    const aoTeclar = (e: KeyboardEvent<HTMLDivElement>) => {
        const direcao = SETAS[e.key];
        const alvo = (e.target as HTMLElement).closest<HTMLElement>(
            "[data-objeto]",
        );
        if (!direcao || !alvo || e.altKey || e.ctrlKey || e.metaKey) return;
        const vizinho = vizinhoNaDirecao(
            objetos,
            alvo.dataset.objeto ?? null,
            direcao,
        );
        e.preventDefault();
        if (vizinho)
            document
                .querySelector<HTMLElement>(`[data-objeto="${vizinho.id}"]`)
                ?.focus({ preventScroll: true });
    };

    return (
        <>
            <div
                className="esc-recorte"
                data-celular={celular || undefined}
                ref={recorteRef}
            >
                <div
                    ref={mundoRef}
                    className="esc-mundo"
                    role="group"
                    aria-label={rotulo}
                    data-movimento={reduzirMovimento ? "fade" : "cheio"}
                    data-caminhando={caminhando || undefined}
                    style={{
                        width: `${escala * 100}%`,
                        left: `${-(visao.esquerda / largura) * escala * 100}%`,
                        aspectRatio: `${largura} / ${altura}`,
                        ...(celular && medida
                            ? {
                                  top: 0,
                                  bottom: "auto",
                                  transform: `translateY(${-(visao.topo / altura) * 100}%)`,
                              }
                            : {}),
                    }}
                    onKeyDown={aoTeclar}
                >
                    <svg
                        className="esc-arte"
                        viewBox={`0 0 ${largura} ${altura}`}
                        aria-hidden="true"
                        focusable="false"
                        preserveAspectRatio="xMidYMid slice"
                    >
                        <Cenario
                            epoca={epoca}
                            feitas={feitas}
                            jogador={jogador}
                        />
                        <g ref={devRef} className="esc-dev">
                            {/* O tamanho do dev é do motor (`dev.escala`): encolhe em torno dos pés, sem mexer na arte da época. */}
                            <g
                                transform={
                                    escalaDoDev === 1
                                        ? undefined
                                        : `translate(${ancora[0]} ${ancora[1]}) scale(${escalaDoDev}) translate(${-ancora[0]} ${-ancora[1]})`
                                }
                            >
                                <Dev variante={variante} />
                            </g>
                        </g>
                    </svg>
                    {objetos.map((o) => {
                        const e = estados[o.id] ?? {
                            naoLidas: 0,
                            destacado: false,
                            estado: null,
                        };
                        const ehNpc = o.tipo === "npc";
                        const nome = [
                            o.rotulo,
                            o.descricao,
                            e.estado,
                            e.naoLidas > 0
                                ? e.naoLidas === 1
                                    ? "1 mensagem nova."
                                    : `${e.naoLidas} mensagens novas.`
                                : null,
                        ]
                            .filter(Boolean)
                            .join(". ")
                            .replace(/\.\./g, ".");
                        return (
                            <button
                                key={o.id}
                                ref={(el) => refDosObjetos(o.id, el)}
                                type="button"
                                className="esc-obj"
                                data-objeto={o.id}
                                data-tipo={o.tipo}
                                data-destacado={
                                    e.destacado || ehNpc || undefined
                                }
                                data-selecionado={
                                    selecionado === o.id || undefined
                                }
                                data-novo={e.naoLidas > 0 || undefined}
                                aria-label={nome}
                                aria-keyshortcuts={
                                    o.atalho ? String(o.atalho) : undefined
                                }
                                style={{
                                    left: pct(o.area.x, largura),
                                    top: pct(o.area.y, altura),
                                    width: pct(o.area.w, largura),
                                    height: pct(o.area.h, altura),
                                }}
                                onClick={() => aoAtivar(o)}
                                onFocus={() => {
                                    setFocado(o.id);
                                    aoFocar(o.id);
                                }}
                                onBlur={() =>
                                    setFocado((f) => (f === o.id ? null : f))
                                }
                            >
                                <span className="esc-pilula" aria-hidden="true">
                                    {o.atalho && !ehNpc ? (
                                        <kbd>{o.atalho}</kbd>
                                    ) : null}
                                    {o.rotulo}
                                </span>
                                {e.naoLidas > 0 && (
                                    <span
                                        className="esc-novo"
                                        aria-hidden="true"
                                    >
                                        novo
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>
            {conteudo.cena.piso && (
                <div
                    className="esc-piso"
                    style={{ background: conteudo.cena.piso }}
                    aria-hidden="true"
                />
            )}
        </>
    );
}
