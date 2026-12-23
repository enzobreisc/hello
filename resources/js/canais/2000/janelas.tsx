import { type CSSProperties, type ReactNode, useState } from "react";

import type { Anexo, CanalProps, MensagemDeTarefa, Remetente } from "../tipos";
import {
    type Chegada,
    SALA,
    apelido,
    doJogador,
    horaCurta,
    janelaDa,
    remetente,
    respondida,
    urgente,
} from "./modelo";
import { Arquivo, Clipe, IconeDaJanela } from "./objetos";
import { Linhas, formatarLinha, paragrafos, textoPlano } from "./texto";

/* ---------- a moldura: janela com bisel, barra de título e barra de status ---------- */

export function Janela({
    titulo,
    icone,
    ativa = false,
    rotulo,
    status,
    className = "",
    children,
    chegada,
}: {
    titulo: string;
    icone?: ReactNode;
    ativa?: boolean;
    rotulo?: string;
    status?: ReactNode;
    className?: string;
    children: ReactNode;
    chegada?: Chegada | null;
}) {
    return (
        <section
            className={`c00-janela ${className}`}
            aria-label={rotulo ?? titulo}
            data-chegada={chegada ?? undefined}
        >
            <header className="c00-titulo" data-ativa={ativa || undefined}>
                {icone}
                <span className="c00-titulo-texto">{titulo}</span>
                <span className="c00-titulo-botoes" aria-hidden="true">
                    <span>_</span>
                    <span>□</span>
                    <span>×</span>
                </span>
            </header>
            <div className="c00-janela-miolo">{children}</div>
            {status && <footer className="c00-status">{status}</footer>}
        </section>
    );
}

/* ---------- anexos: como o Carteiro mostrava o arquivo, a tabela ou a figura ---------- */

export function Anexos({ anexos }: { anexos: Anexo[] }) {
    return (
        <div className="c00-anexos">
            {anexos.map((a, i) => (
                <AnexoAberto key={i} anexo={a} />
            ))}
        </div>
    );
}

function AnexoAberto({ anexo }: { anexo: Anexo }) {
    switch (anexo.tipo) {
        case "codigo":
        case "log": {
            const linhas = anexo.conteudo.replace(/\r\n?/g, "\n").split("\n");
            return (
                <figure
                    className={`c00-anexo c00-anexo-${anexo.tipo}`}
                    aria-label={`Anexo: ${anexo.titulo}`}
                >
                    <figcaption className="c00-anexo-titulo">
                        <Clipe /> {anexo.titulo}
                    </figcaption>
                    <pre className="c00-codigo">
                        {linhas.map((l, i) => (
                            <span key={i} className="c00-codigo-linha">
                                {anexo.tipo === "codigo" && (
                                    <span className="c00-num">
                                        {String(i + 1).padStart(2, " ")}
                                    </span>
                                )}
                                {l === "" ? " " : l}
                                {"\n"}
                            </span>
                        ))}
                    </pre>
                </figure>
            );
        }
        case "tabela":
            return (
                <figure
                    className="c00-anexo c00-anexo-tabela"
                    aria-label={`Anexo: ${anexo.titulo}`}
                >
                    <figcaption className="c00-anexo-titulo">
                        <Clipe /> {anexo.titulo}
                    </figcaption>
                    <table className="c00-tabela">
                        <thead>
                            <tr>
                                {anexo.colunas.map((c) => (
                                    <th key={c} scope="col">
                                        {c}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {anexo.linhas.map((l, i) => (
                                <tr key={i}>
                                    {l.map((c, j) => (
                                        <td key={j}>{c}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </figure>
            );
        case "imagem":
            return (
                <figure
                    className="c00-anexo c00-anexo-imagem"
                    aria-label={`Anexo: ${anexo.titulo}`}
                >
                    <figcaption className="c00-anexo-titulo">
                        <Clipe /> {anexo.titulo}
                    </figcaption>
                    {anexo.svg ? (
                        // data: URI dentro de <img>: o navegador não roda script de SVG carregado assim.
                        <img
                            src={`data:image/svg+xml;utf8,${encodeURIComponent(anexo.svg)}`}
                            alt={anexo.descricao}
                        />
                    ) : (
                        <p className="c00-imagem-vazia">
                            <span className="c00-imagem-x" aria-hidden="true" />
                            {anexo.descricao}
                        </p>
                    )}
                </figure>
            );
        case "arquivo":
            return (
                <figure
                    className="c00-anexo c00-anexo-arquivo"
                    aria-label={`Anexo: arquivo ${anexo.titulo}, ${anexo.tamanho}`}
                >
                    <Arquivo />
                    <figcaption>
                        <span className="c00-arquivo-nome">{anexo.titulo}</span>
                        <span className="c00-arquivo-tamanho">
                            {anexo.tamanho}
                        </span>
                    </figcaption>
                </figure>
            );
    }
}

function Corpo({ corpo, chave }: { corpo: string; chave: string }) {
    return (
        <>
            {paragrafos(corpo).map((linhas, i) => (
                <p key={i}>
                    <Linhas linhas={linhas} chave={`${chave}${i}`} />
                </p>
            ))}
        </>
    );
}

function Pedido({ texto }: { texto: string }) {
    return (
        <p className="c00-pedido">
            <span className="c00-pedido-rotulo">Pedido</span> {texto}
        </p>
    );
}

/* ---------- respostas prontas: o rascunho que o jogador escolhe ---------- */

export function Respostas({
    mensagem,
    mensagens,
    onResponder,
    modo,
}: {
    mensagem: MensagemDeTarefa;
    mensagens: readonly MensagemDeTarefa[];
    onResponder?: CanalProps["onResponder"];
    modo: "email" | "conversa";
}) {
    if (!onResponder || doJogador(mensagem.de) || !mensagem.respostas?.length)
        return null;
    const respostaId = respondida(mensagem, mensagens);
    const escolhida = mensagem.respostas.find((r) => r.id === respostaId);
    const quem = remetente(mensagem.de)?.nome ?? "";
    return (
        <section
            className={`c00-respostas c00-respostas-${modo}`}
            aria-label={
                modo === "email" ? "Responder o e-mail" : `Responder ${quem}`
            }
        >
            {escolhida ? (
                <p className="c00-respondido">
                    <span className="c00-enviado">
                        {modo === "email" ? "Enviado" : "Digitado"}
                    </span>
                    {modo === "email" ? "Você respondeu" : "Você mandou"}: “
                    {textoPlano(escolhida.texto)}”
                </p>
            ) : (
                <>
                    <h3>
                        {modo === "email" ? "Responder" : "Digitar"}{" "}
                        <span>escolha uma resposta (muda só o tom)</span>
                    </h3>
                    <ul>
                        {mensagem.respostas.map((r) => (
                            <li key={r.id}>
                                <button
                                    type="button"
                                    className="c00-botao c00-resposta"
                                    onClick={() =>
                                        onResponder(mensagem.id, r.id)
                                    }
                                >
                                    {r.texto}
                                </button>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </section>
    );
}

/* ---------- o e-mail aberto no Carteiro ---------- */

export function LeitorDeEmail({
    mensagem: m,
    mensagens,
    chegada,
    nomeDoJogador,
    lida,
    onResponder,
}: {
    mensagem: MensagemDeTarefa;
    mensagens: readonly MensagemDeTarefa[];
    chegada: Chegada | null;
    nomeDoJogador: string;
    lida: boolean;
    onResponder?: CanalProps["onResponder"];
}) {
    // A chegada vale só para a montagem: se a tela re-renderizar, o e-mail não desce de novo.
    const [chegadaFixa] = useState(chegada);
    const r = remetente(m.de);
    const seu = doJogador(m.de);
    const respondido = seu
        ? [...mensagens]
              .slice(
                  0,
                  mensagens.findIndex((x) => x.id === m.id),
              )
              .reverse()
              .find((x) => !doJogador(x.de))
        : null;
    const assunto =
        m.assunto ??
        (respondido?.assunto
            ? `Re: ${respondido.assunto.replace(/^Re:\s*/i, "")}`
            : seu
              ? "Resposta"
              : "(sem assunto)");
    const quem = seu ? `Sua resposta` : `E-mail de ${r?.nome ?? m.de.nome}`;
    const status = seu
        ? "Mensagem enviada"
        : lida
          ? "Mensagem lida"
          : "Mensagem nova";
    return (
        <Janela
            titulo={`${assunto} · Carteiro`}
            icone={
                <IconeDaJanela
                    janela={seu ? "enviada" : "email"}
                    aberto={!seu}
                />
            }
            ativa
            rotulo="Mensagem aberta"
            className="c00-leitor c00-leitor-email"
            chegada={chegadaFixa}
            status={
                <>
                    <span
                        className="c00-status-celula c00-status-download"
                        aria-hidden="true"
                    >
                        Recebendo mensagem…
                    </span>
                    <span className="c00-status-celula c00-status-final">
                        {status}
                    </span>
                    {urgente(m) && !seu && (
                        <span className="c00-status-celula c00-status-urgente">
                            Prioridade alta
                        </span>
                    )}
                    {m.anexos?.length ? (
                        <span className="c00-status-celula">
                            {m.anexos.length}{" "}
                            {m.anexos.length === 1 ? "anexo" : "anexos"}
                        </span>
                    ) : null}
                </>
            }
        >
            <article className="c00-email" aria-label={`${quem}: ${assunto}`}>
                <dl className="c00-cabecalho">
                    <div>
                        <dt>De:</dt>
                        <dd>
                            {seu ? (
                                nomeDoJogador
                            ) : (
                                <>
                                    <span
                                        className="c00-amostra"
                                        style={
                                            { "--cor": r?.cor } as CSSProperties
                                        }
                                        aria-hidden="true"
                                    />
                                    {r?.nome}{" "}
                                    <span className="c00-papel">
                                        ({r?.papel})
                                    </span>
                                </>
                            )}
                        </dd>
                    </div>
                    <div>
                        <dt>Para:</dt>
                        <dd>
                            {seu
                                ? respondido
                                    ? remetente(respondido.de)?.nome
                                    : ""
                                : nomeDoJogador}
                        </dd>
                    </div>
                    <div>
                        <dt>Data:</dt>
                        <dd>{m.hora}</dd>
                    </div>
                    <div>
                        <dt>Assunto:</dt>
                        <dd className="c00-assunto">
                            {urgente(m) && !seu && (
                                <span
                                    className="c00-prioridade"
                                    title="Prioridade alta"
                                >
                                    !
                                </span>
                            )}
                            {assunto}
                        </dd>
                    </div>
                </dl>
                <div className="c00-email-corpo">
                    <div className="c00-email-texto">
                        <Corpo
                            corpo={m.corpo.replace(/\{nome\}/g, nomeDoJogador)}
                            chave={m.id}
                        />
                    </div>
                    {m.pedido && <Pedido texto={m.pedido} />}
                    {m.anexos && m.anexos.length > 0 && (
                        <Anexos anexos={m.anexos} />
                    )}
                </div>
            </article>
            <Respostas
                mensagem={m}
                mensagens={mensagens}
                onResponder={onResponder}
                modo="email"
            />
        </Janela>
    );
}

/* ---------- conversa no Psiu e na sala: o histórico até agora, a mensagem aberta em destaque ---------- */

function LinhaDeConversa({
    m,
    ativa,
    chegada,
    nomeDoJogador,
    sala,
    lida,
}: {
    m: MensagemDeTarefa;
    ativa: boolean;
    chegada: Chegada | null;
    nomeDoJogador: string;
    sala: boolean;
    lida: boolean;
}) {
    const r = remetente(m.de);
    const seu = doJogador(m.de);
    const nome = seu ? nomeDoJogador : (r?.nome ?? m.de.nome);
    const linhas = m.corpo
        .replace(/\{nome\}/g, nomeDoJogador)
        .replace(/\r\n?/g, "\n")
        .split("\n")
        .filter((l) => l.trim() !== "");
    const cor = { "--cor": seu ? "#7A2E5D" : r?.cor } as CSSProperties;
    const quem = seu ? "Você" : nome;
    return (
        <li
            className={`c00-fala ${seu ? "c00-fala-sua" : ""} ${urgente(m) && !seu ? "c00-fala-urgente" : ""}`}
            data-chegada={chegada ?? undefined}
            aria-current={ativa ? "true" : undefined}
            style={{ ...cor, "--linhas": linhas.length } as CSSProperties}
        >
            <article
                aria-label={`${sala ? "Na sala" : "No Psiu"}, ${quem}, ${horaCurta(m.hora)}${!seu ? (lida ? ", lida" : ", nova") : ""}`}
            >
                {sala ? (
                    linhas.map((l, i) => (
                        <p
                            key={i}
                            className="c00-irc-linha"
                            style={{ "--i": i } as CSSProperties}
                        >
                            <span className="c00-irc-hora">
                                [{horaCurta(m.hora).slice(0, 5)}]
                            </span>{" "}
                            <span className="c00-irc-nick">
                                &lt;
                                {seu ? apelido(nomeDoJogador) : apelido(nome)}
                                &gt;
                            </span>{" "}
                            {formatarLinha(l, `${m.id}${i}`)}
                        </p>
                    ))
                ) : (
                    <>
                        <p className="c00-psiu-quem">
                            <span className="c00-amostra" aria-hidden="true" />
                            <strong>{quem}</strong>{" "}
                            <span className="c00-psiu-hora">
                                ({horaCurta(m.hora)}):
                            </span>
                        </p>
                        <div className="c00-psiu-texto">
                            {linhas.map((l, i) => (
                                <p
                                    key={i}
                                    style={{ "--i": i } as CSSProperties}
                                >
                                    {formatarLinha(l, `${m.id}${i}`)}
                                </p>
                            ))}
                        </div>
                    </>
                )}
                {m.pedido && <Pedido texto={m.pedido} />}
                {m.anexos && m.anexos.length > 0 && (
                    <Anexos anexos={m.anexos} />
                )}
            </article>
        </li>
    );
}

export function Conversa({
    tipo,
    conversa,
    ativa,
    mensagens,
    chegada,
    nomeDoJogador,
    lidas,
    onResponder,
}: {
    tipo: "psiu" | "irc";
    conversa: MensagemDeTarefa[];
    ativa: MensagemDeTarefa;
    mensagens: readonly MensagemDeTarefa[];
    chegada: Chegada | null;
    nomeDoJogador: string;
    lidas: ReadonlySet<string>;
    onResponder?: CanalProps["onResponder"];
}) {
    const [chegadaFixa] = useState(chegada);
    const sala = tipo === "irc";
    const contato = sala
        ? null
        : (conversa.map((m) => remetente(m.de)).find(Boolean) ?? null);
    const ate = conversa.findIndex((m) => m.id === ativa.id);
    // Mostra até a mensagem aberta e as falas do jogador que vieram logo depois dela.
    let fim = ate;
    while (fim + 1 < conversa.length && doJogador(conversa[fim + 1].de)) fim++;
    const visiveis = conversa.slice(0, fim + 1);
    // Na sala estão os de sempre: quem já falou com o jogador no Psiu ou na sala, menos o cliente, que não frequenta.
    const presentes = sala
        ? [
              ...new Map(
                  mensagens
                      .filter((m) => janelaDa(m) !== "email")
                      .map((m) => remetente(m.de))
                      .filter((r): r is Remetente => !!r)
                      .map((r) => [r.id, r]),
              ).values(),
          ]
        : [];
    const titulo = sala
        ? `${SALA} · bate-papo`
        : `Psiu! conversa com ${contato?.nome ?? ""}`;
    return (
        <Janela
            titulo={titulo}
            icone={<IconeDaJanela janela={tipo} />}
            ativa
            rotulo="Conversa aberta"
            className={`c00-leitor c00-leitor-${tipo}`}
            chegada={chegadaFixa === "chacoalha" ? "chacoalha" : null}
            status={
                sala ? (
                    <span className="c00-status-celula">
                        {presentes.length + 1} na sala ·{" "}
                        {nomeDoJogador ? apelido(nomeDoJogador) : "você"}{" "}
                        conectado
                    </span>
                ) : (
                    <span className="c00-status-celula">
                        {contato?.id === "hello"
                            ? "memória: 64 mega"
                            : "Disponível"}
                    </span>
                )
            }
        >
            {sala ? (
                <p className="c00-irc-topico">
                    <span>Tópico:</span> pizza fria é sabor, não defeito | o
                    site do Fausto vai pro ar
                </p>
            ) : (
                contato && (
                    <p className="c00-psiu-contato">
                        <span
                            className="c00-amostra"
                            style={{ "--cor": contato.cor } as CSSProperties}
                            aria-hidden="true"
                        />
                        <strong>{contato.nome}</strong>{" "}
                        <span className="c00-papel">{contato.papel}</span>
                    </p>
                )
            )}
            <div className="c00-conversa-corpo">
                <ol
                    className={`c00-conversa ${sala ? "c00-irc" : "c00-psiu"}`}
                    aria-label={
                        sala
                            ? `Falas na sala ${SALA}`
                            : `Conversa com ${contato?.nome ?? ""}`
                    }
                >
                    {sala && (
                        <li className="c00-irc-aviso" aria-hidden="true">
                            *** {apelido(nomeDoJogador)} entrou em {SALA}
                        </li>
                    )}
                    {visiveis.map((m) => (
                        <LinhaDeConversa
                            key={m.id}
                            m={m}
                            ativa={m.id === ativa.id}
                            chegada={
                                m.id === ativa.id && chegadaFixa !== "chacoalha"
                                    ? chegadaFixa
                                    : null
                            }
                            nomeDoJogador={nomeDoJogador}
                            sala={sala}
                            lida={lidas.has(m.id)}
                        />
                    ))}
                </ol>
                {sala && (
                    <ul
                        className="c00-irc-nicks"
                        aria-label="Quem está na sala"
                    >
                        {presentes.map((r) => (
                            <li
                                key={r.id}
                                style={{ "--cor": r.cor } as CSSProperties}
                            >
                                <span
                                    className="c00-amostra"
                                    aria-hidden="true"
                                />
                                {r.id === "rubao" ? "@" : ""}
                                {apelido(r.nome)}
                            </li>
                        ))}
                        <li style={{ "--cor": "#7A2E5D" } as CSSProperties}>
                            <span className="c00-amostra" aria-hidden="true" />
                            {apelido(nomeDoJogador)}
                        </li>
                    </ul>
                )}
            </div>
            <Respostas
                mensagem={ativa}
                mensagens={mensagens}
                onResponder={onResponder}
                modo="conversa"
            />
        </Janela>
    );
}
