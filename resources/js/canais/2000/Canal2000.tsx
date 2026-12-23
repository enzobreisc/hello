import "./canal2000.css";

import { type CSSProperties, useEffect, useRef, useState } from "react";

import type { CanalProps, MensagemDeTarefa, Remetente } from "../tipos";
import {
    type Chegada,
    type Janela,
    SALA,
    NOME_DA_JANELA,
    chegadaDa,
    conversaDa,
    daConversa,
    doJogador,
    horaCurta,
    janelaDa,
    relogio,
    remetente,
    selo,
    urgente,
} from "./modelo";
import {
    CaixaDePizza,
    Caneca,
    Clipe,
    Gabinete,
    IconeDaJanela,
    JanelaDaRua,
    Modem,
    PilhaDeCds,
    Planta,
    Relogio,
    Simbolo,
    Telefone,
} from "./objetos";
import { Conversa, LeitorDeEmail } from "./janelas";
import { resumo } from "./texto";

/** Quanto o modem fica piscando RD e SD depois que algo chega. */
export const TEMPO_DE_DOWNLOAD = 2400;

/** O que o post-it na parede lembra: o pedido da mensagem aberta (ou da última que pediu algo). */
export function lembrete(
    mensagens: readonly MensagemDeTarefa[],
    ativa: MensagemDeTarefa | null,
): string | null {
    const fonte = ativa?.pedido
        ? ativa
        : [...mensagens].reverse().find((m) => m.pedido);
    return fonte?.pedido ? resumo(fonte.pedido, 96) : null;
}

/** Um contato do Psiu (ou a sala) na lista de conversas. */
interface Contato {
    chave: string;
    janela: "psiu" | "irc";
    nome: string;
    cor: string;
    novas: number;
    ultima: MensagemDeTarefa;
    /** O que abrir ao clicar: a primeira não lida, ou a última. */
    abrir: MensagemDeTarefa;
}

export function contatos(
    mensagens: readonly MensagemDeTarefa[],
    lidas: ReadonlySet<string>,
): Contato[] {
    const porChave = new Map<string, MensagemDeTarefa[]>();
    for (const m of mensagens) {
        if (janelaDa(m) === "email") continue;
        const k = conversaDa(m, mensagens);
        porChave.set(k, [...(porChave.get(k) ?? []), m]);
    }
    return [...porChave.entries()].map(([chave, lista]) => {
        const deOutros = lista.filter((m) => !doJogador(m.de));
        const naoLidas = deOutros.filter((m) => !lidas.has(m.id));
        const sala = chave.startsWith("irc:");
        const r = deOutros.map((m) => remetente(m.de)).find(Boolean) as
            Remetente | undefined;
        return {
            chave,
            janela: sala ? "irc" : "psiu",
            nome: sala ? SALA : (r?.nome ?? "Você"),
            cor: sala ? "#2C7A7B" : (r?.cor ?? "#7A2E5D"),
            novas: naoLidas.length,
            ultima: lista[lista.length - 1],
            abrir:
                naoLidas[0] ??
                deOutros[deOutros.length - 1] ??
                lista[lista.length - 1],
        };
    });
}

/** A mesa do dev em 2000: o quarto de madrugada em cima e, na tela do monitor, o Carteiro, o Psiu e a sala #agencia. */
export default function Canal2000({
    mensagens,
    ativaId,
    lidas,
    novaId = null,
    nomeDoJogador,
    reduzirMovimento,
    onAbrir,
    onResponder,
}: CanalProps) {
    const ativa = mensagens.find((m) => m.id === ativaId) ?? null;

    // Cada mensagem nova anima uma vez só, mesmo que o jogador abra outra e volte.
    const animadas = useRef(new Set<string>());
    const chegadaDaAtiva: Chegada | null =
        ativa && ativa.id === novaId && !animadas.current.has(ativa.id)
            ? chegadaDa(ativa, reduzirMovimento)
            : null;
    useEffect(() => {
        if (ativa && chegadaDaAtiva) animadas.current.add(ativa.id);
    }, [ativa, chegadaDaAtiva]);

    // O modem pisca RD e SD um pouco quando algo chega.
    const [recebendo, setRecebendo] = useState(false);
    useEffect(() => {
        if (!novaId || reduzirMovimento) return;
        setRecebendo(true);
        const t = window.setTimeout(
            () => setRecebendo(false),
            TEMPO_DE_DOWNLOAD,
        );
        return () => window.clearTimeout(t);
    }, [novaId, reduzirMovimento]);

    const emails = [
        ...mensagens.filter((m) => janelaDa(m) === "email"),
    ].reverse();
    const conversas = contatos(mensagens, lidas);
    const naoLidas = (j: Janela) =>
        mensagens.filter((m) => janelaDa(m) === j && selo(m, lidas) === "novo")
            .length;
    const novasEmail = naoLidas("email");
    const hora = relogio(mensagens) ?? { h: 23, min: 40 };
    const relogioTexto = `${String(hora.h).padStart(2, "0")}:${String(hora.min).padStart(2, "0")}`;
    const lembra = lembrete(mensagens, ativa);
    const janelaAtiva = ativa ? janelaDa(ativa) : null;

    const abrirJanela = (j: Janela) => {
        if (j === "email") {
            const alvo =
                [...emails].reverse().find((m) => selo(m, lidas) === "novo") ??
                emails[0];
            if (alvo) onAbrir(alvo.id);
            return;
        }
        const c =
            conversas.find((x) => x.janela === j && x.novas > 0) ??
            conversas.find((x) => x.janela === j);
        if (c) onAbrir(c.abrir.id);
    };

    return (
        <section
            className="c00"
            data-epoca="2000"
            data-reduzir={reduzirMovimento || undefined}
            aria-label="Mesa do dev, 2000"
        >
            <div className="c00-palco">
                <div className="c00-cena" aria-hidden="true">
                    <div className="c00-parede" />
                    <div className="c00-tampo" />
                    <div className="c00-teclado" />
                </div>
                <div className="c00-lado c00-lado-esq">
                    <div className="c00-janela-rua-lugar" aria-hidden="true">
                        <JanelaDaRua />
                    </div>
                    {lembra && (
                        <p className="c00-postit">
                            <span className="c00-postit-titulo">
                                Não esquecer:
                            </span>{" "}
                            {lembra}
                        </p>
                    )}
                    <div className="c00-gabinete-lugar" aria-hidden="true">
                        <Gabinete trabalhando={recebendo} />
                    </div>
                </div>
                <div className="c00-lado c00-lado-dir">
                    <div className="c00-relogio-lugar" aria-hidden="true">
                        <Relogio h={hora.h} min={hora.min} />
                    </div>
                    <div className="c00-planta-lugar" aria-hidden="true">
                        <Planta />
                    </div>
                    <div className="c00-modem-lugar">
                        <span className="c00-modem-estado" role="status">
                            {recebendo ? "Recebendo dados…" : ""}
                        </span>
                        <span className="c00-modem-mesa" aria-hidden="true">
                            <Modem recebendo={recebendo} />
                            <Telefone />
                        </span>
                    </div>
                </div>
                <div className="c00-frente" aria-hidden="true">
                    <div className="c00-caneca-lugar">
                        <Caneca />
                    </div>
                    <div className="c00-pizza-lugar">
                        <CaixaDePizza />
                    </div>
                    <div className="c00-cds-lugar">
                        <PilhaDeCds />
                    </div>
                </div>

                <div className="c00-monitor">
                    <span className="c00-marca" aria-hidden="true">
                        SOLAR 15
                    </span>
                    <div className="c00-tela">
                        <div className="c00-area">
                            <div className="c00-listas">
                                <nav
                                    className="c00-janela c00-caixa"
                                    aria-label="Caixa de entrada"
                                >
                                    <h2 className="c00-titulo">
                                        <IconeDaJanela janela="email" />
                                        <span className="c00-titulo-texto">
                                            Carteiro: Caixa de entrada
                                        </span>
                                        <span className="c00-contagem">
                                            {novasEmail > 0
                                                ? `${novasEmail} ${novasEmail === 1 ? "nova" : "novas"}`
                                                : "tudo lido"}
                                        </span>
                                    </h2>
                                    <div
                                        className="c00-caixa-cabeca"
                                        aria-hidden="true"
                                    >
                                        <span />
                                        <span>De</span>
                                        <span>Assunto</span>
                                        <span>Recebido</span>
                                    </div>
                                    {emails.length === 0 ? (
                                        <p className="c00-vazio">
                                            Caixa vazia. O modem está ligado; o
                                            que chegar cai aqui.
                                        </p>
                                    ) : (
                                        <ol className="c00-caixa-lista">
                                            {emails.map((m) => {
                                                const s = selo(m, lidas);
                                                const r = remetente(m.de);
                                                const seu = doJogador(m.de);
                                                const anexo =
                                                    !!m.anexos?.length;
                                                return (
                                                    <li
                                                        key={m.id}
                                                        data-selo={s}
                                                    >
                                                        <button
                                                            type="button"
                                                            className="c00-item"
                                                            onClick={() =>
                                                                onAbrir(m.id)
                                                            }
                                                            aria-current={
                                                                m.id === ativaId
                                                                    ? "true"
                                                                    : undefined
                                                            }
                                                            aria-label={`E-mail ${seu ? "enviado por você" : `de ${r?.nome}`}${m.assunto ? `: ${m.assunto}` : ""}, ${horaCurta(m.hora)}${s === "novo" ? ", não lido" : s === "lido" ? ", lido" : ""}${urgente(m) && !seu ? ", prioridade alta" : ""}${anexo ? ", com anexo" : ""}`}
                                                        >
                                                            <span
                                                                className="c00-item-icones"
                                                                aria-hidden="true"
                                                            >
                                                                <IconeDaJanela
                                                                    janela={
                                                                        seu
                                                                            ? "enviada"
                                                                            : "email"
                                                                    }
                                                                    aberto={
                                                                        s ===
                                                                        "lido"
                                                                    }
                                                                />
                                                                {urgente(m) &&
                                                                !seu ? (
                                                                    <span className="c00-prioridade">
                                                                        !
                                                                    </span>
                                                                ) : (
                                                                    <span />
                                                                )}
                                                                {anexo ? (
                                                                    <Clipe />
                                                                ) : (
                                                                    <span />
                                                                )}
                                                            </span>
                                                            <span className="c00-item-de">
                                                                {seu
                                                                    ? "Você"
                                                                    : r?.nome}
                                                            </span>
                                                            <span className="c00-item-assunto">
                                                                {m.assunto?.replace(
                                                                    /\{nome\}/g,
                                                                    nomeDoJogador,
                                                                ) ??
                                                                    resumo(
                                                                        m.corpo,
                                                                        50,
                                                                    )}
                                                            </span>
                                                            <span className="c00-item-hora">
                                                                {horaCurta(
                                                                    m.hora,
                                                                )}
                                                            </span>
                                                        </button>
                                                    </li>
                                                );
                                            })}
                                        </ol>
                                    )}
                                </nav>

                                <nav
                                    className="c00-janela c00-contatos"
                                    aria-label="Conversas: Psiu e sala"
                                >
                                    <h2 className="c00-titulo">
                                        <IconeDaJanela janela="psiu" />
                                        <span className="c00-titulo-texto">
                                            Psiu! e {SALA}
                                        </span>
                                    </h2>
                                    {conversas.length === 0 ? (
                                        <p className="c00-vazio">
                                            Ninguém chamou ainda.
                                        </p>
                                    ) : (
                                        <ol className="c00-contatos-lista">
                                            {conversas.map((c) => (
                                                <li
                                                    key={c.chave}
                                                    data-novas={
                                                        c.novas > 0 || undefined
                                                    }
                                                >
                                                    <button
                                                        type="button"
                                                        className="c00-item c00-contato"
                                                        onClick={() =>
                                                            onAbrir(c.abrir.id)
                                                        }
                                                        aria-current={
                                                            ativa &&
                                                            conversaDa(
                                                                ativa,
                                                                mensagens,
                                                            ) === c.chave
                                                                ? "true"
                                                                : undefined
                                                        }
                                                        aria-label={`${c.janela === "irc" ? `Sala ${SALA}` : `Psiu de ${c.nome}`}, ${horaCurta(c.ultima.hora)}, ${c.novas > 0 ? `${c.novas} ${c.novas === 1 ? "nova" : "novas"}` : "tudo lido"}`}
                                                    >
                                                        {c.janela === "irc" ? (
                                                            <IconeDaJanela janela="irc" />
                                                        ) : (
                                                            <span
                                                                className="c00-amostra"
                                                                style={
                                                                    {
                                                                        "--cor":
                                                                            c.cor,
                                                                    } as CSSProperties
                                                                }
                                                                aria-hidden="true"
                                                            />
                                                        )}
                                                        <span className="c00-contato-nome">
                                                            {c.nome}
                                                        </span>
                                                        <span className="c00-contato-resumo">
                                                            {resumo(
                                                                c.ultima.corpo.split(
                                                                    "\n",
                                                                )[0],
                                                                40,
                                                            )}
                                                        </span>
                                                        <span
                                                            className="c00-contato-novas"
                                                            aria-hidden="true"
                                                        >
                                                            {c.novas > 0
                                                                ? `${c.novas} ${c.novas === 1 ? "nova" : "novas"}`
                                                                : horaCurta(
                                                                      c.ultima
                                                                          .hora,
                                                                  )}
                                                        </span>
                                                    </button>
                                                </li>
                                            ))}
                                        </ol>
                                    )}
                                </nav>
                            </div>

                            <div className="c00-leitura">
                                {ativa ? (
                                    janelaAtiva === "email" ? (
                                        <LeitorDeEmail
                                            key={ativa.id}
                                            mensagem={ativa}
                                            mensagens={mensagens}
                                            chegada={chegadaDaAtiva}
                                            nomeDoJogador={nomeDoJogador}
                                            lida={lidas.has(ativa.id)}
                                            onResponder={onResponder}
                                        />
                                    ) : (
                                        <Conversa
                                            key={ativa.id}
                                            tipo={janelaAtiva as "psiu" | "irc"}
                                            conversa={daConversa(
                                                conversaDa(ativa, mensagens),
                                                mensagens,
                                            )}
                                            ativa={ativa}
                                            mensagens={mensagens}
                                            chegada={chegadaDaAtiva}
                                            nomeDoJogador={nomeDoJogador}
                                            lidas={lidas}
                                            onResponder={onResponder}
                                        />
                                    )
                                ) : (
                                    <div className="c00-nada-aberto">
                                        <p>
                                            {mensagens.length === 0
                                                ? "Nenhuma mensagem por enquanto. Depois da meia-noite, a internet custa um pulso só."
                                                : "Nada aberto. Escolha um e-mail ou uma conversa."}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div
                            className="c00-barra"
                            role="group"
                            aria-label="Barra de tarefas"
                        >
                            <span className="c00-inicio" aria-hidden="true">
                                <Simbolo /> Início
                            </span>
                            <span
                                className="c00-barra-sulco"
                                aria-hidden="true"
                            />
                            {(["email", "psiu", "irc"] as const).map((j) => {
                                const n = naoLidas(j);
                                const existe = mensagens.some(
                                    (m) => janelaDa(m) === j,
                                );
                                if (!existe) return null;
                                return (
                                    <button
                                        key={j}
                                        type="button"
                                        className="c00-tarefa"
                                        data-ativa={
                                            janelaAtiva === j || undefined
                                        }
                                        data-piscando={
                                            (n > 0 && !reduzirMovimento) ||
                                            undefined
                                        }
                                        onClick={() => abrirJanela(j)}
                                        aria-label={`${j === "email" ? "Carteiro" : NOME_DA_JANELA[j]}${n > 0 ? `, ${n} ${n === 1 ? "nova" : "novas"}` : ""}`}
                                    >
                                        <IconeDaJanela janela={j} />
                                        <span>
                                            {j === "email"
                                                ? "Carteiro"
                                                : j === "psiu"
                                                  ? "Psiu!"
                                                  : SALA}
                                        </span>
                                        {n > 0 && (
                                            <span className="c00-tarefa-novas">
                                                {n}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                            <span className="c00-bandeja">
                                <span
                                    className="c00-bandeja-modem"
                                    data-recebendo={recebendo || undefined}
                                    aria-hidden="true"
                                >
                                    <span />
                                    <span />
                                </span>
                                <span className="c00-bandeja-conexao">
                                    Conectado a 56.000 bps
                                </span>
                                <span className="c00-bandeja-hora">
                                    {relogioTexto}
                                </span>
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
