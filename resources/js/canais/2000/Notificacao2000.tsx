import "./canal2000.css";

import type { CSSProperties } from "react";

import type { MensagemDeTarefa } from "../tipos";
import { SALA, horaCurta, janelaDa, remetente, urgente } from "./modelo";
import { IconeDaJanela } from "./objetos";
import { resumo } from "./texto";

export interface NotificacaoProps {
    mensagem: MensagemDeTarefa;
    reduzirMovimento: boolean;
    onAbrir(id: string): void;
    onFechar?(): void;
}

const CHAMADA = {
    email: {
        programa: "Carteiro",
        titulo: "Você tem e-mail novo",
        acao: "Ler o e-mail",
    },
    psiu: {
        programa: "Psiu!",
        titulo: "Psiu! Alguém chamou",
        acao: "Abrir a conversa",
    },
    irc: {
        programa: SALA,
        titulo: `Falaram em ${SALA}`,
        acao: "Ir para a sala",
    },
} as const;

/** Aviso curto de mensagem nova: a janelinha que sobe da bandeja, ao lado do relógio, como os mensageiros faziam. */
export default function Notificacao2000({
    mensagem: m,
    reduzirMovimento,
    onAbrir,
    onFechar,
}: NotificacaoProps) {
    const janela = janelaDa(m);
    const chamada = CHAMADA[janela];
    const r = remetente(m.de);
    const chegada = reduzirMovimento
        ? "fade"
        : urgente(m) && janela === "psiu"
          ? "chacoalha"
          : "sobe";
    const titulo =
        janela === "psiu" && r ? `${r.nome} chamou você` : chamada.titulo;
    return (
        <div
            className={`c00-aviso c00-aviso-${janela}`}
            data-epoca="2000"
            data-chegada={chegada}
            role="status"
            aria-live="polite"
        >
            <p className="c00-titulo c00-aviso-barra" data-ativa>
                <IconeDaJanela janela={janela} />
                <span className="c00-titulo-texto">{chamada.programa}</span>
            </p>
            <div className="c00-aviso-miolo">
                <p className="c00-aviso-titulo">
                    {titulo}
                    {urgente(m) && (
                        <span className="c00-aviso-urgente">Urgente</span>
                    )}
                </p>
                <p className="c00-aviso-de">
                    <span
                        className="c00-amostra"
                        style={
                            { "--cor": r?.cor ?? "#7A2E5D" } as CSSProperties
                        }
                        aria-hidden="true"
                    />
                    {r ? `${r.nome}, ${r.papel}` : m.de.nome}{" "}
                    <span className="c00-aviso-hora">
                        · {horaCurta(m.hora)}
                    </span>
                </p>
                <p className="c00-aviso-resumo">
                    {m.assunto ?? resumo(m.corpo, 80)}
                </p>
                <div className="c00-aviso-acoes">
                    <button
                        type="button"
                        className="c00-botao c00-botao-acao"
                        onClick={() => onAbrir(m.id)}
                    >
                        {chamada.acao}
                    </button>
                    {onFechar && (
                        <button
                            type="button"
                            className="c00-botao"
                            onClick={onFechar}
                        >
                            Depois
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
