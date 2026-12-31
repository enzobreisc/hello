import { Head, Link, router, usePage } from "@inertiajs/react";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactElement } from "react";

import Layout from "../componentes/Layout";
import {
    IlustracaoFacil,
    IlustracaoNormal,
    IlustracaoPasseio,
} from "../entrada/Ilustracoes";
import Seta from "../entrada/Seta";
import "../entrada/entrada.css";
import { escolherModo } from "../fase/api";
import { MULTIPLICADOR_DO_MODO } from "../fase/modos";
import { corDaFase } from "../tema";
import type { CartaoDeModo, ModoDeJogo, PropsCompartilhadas } from "../tipos";
import "./modo.css";

interface Props {
    modos: CartaoDeModo[];
    atual: ModoDeJogo;
    primeiraFase: number;
    /** Para onde a escolha leva: a abertura na primeira vez, a fase para quem já começou. */
    proximo?: string;
    /** Já escolheu um modo antes? Só na primeira vez a tela abre com a pergunta. */
    jaEscolheu?: boolean;
    /** Vindo do fim do Passeio: o modo que a tela sugere (só pré-marca o cartão). */
    sugerido?: ModoDeJogo | null;
}

const EXTENSAO_DA_FASE: Record<number, { ext: string; ano: number }> = {
    1: { ext: "asm", ano: 1985 },
    2: { ext: "c", ano: 1989 },
    3: { ext: "php", ano: 2000 },
    4: { ext: "sql", ano: 2005 },
    5: { ext: "js", ano: 2015 },
    6: { ext: "md", ano: 2026 },
};

/** As três respostas de "Você já programou?": o texto de cada uma é o da v1. `modo` vazio = Passeio (não grava modo). */
const RESPOSTAS: {
    pilula: string;
    titulo: string;
    explica: string;
    nota: string;
    arte: string;
    modo?: ModoDeJogo;
    Arte: () => ReactElement;
}[] = [
    {
        pilula: "Passeio",
        titulo: "Nunca. Quero só ver como é.",
        explica:
            "Passeio: você vê o código pronto e lê o que cada parte faz, sem digitar nada.",
        nota: "Fora do ranking",
        arte: "#2D6CA2",
        Arte: IlustracaoPasseio,
    },
    {
        pilula: "Fácil",
        titulo: "Um pouco.",
        explica:
            "Modo Fácil: código guiado, pistas grátis e a solução comentada se travar.",
        nota: "Pistas grátis",
        arte: "#5E8F8A",
        modo: "facil",
        Arte: IlustracaoFacil,
    },
    {
        pilula: "Normal",
        titulo: "Sim, bastante.",
        explica:
            "Modo Normal: o jogo como foi desenhado, com pistas que custam pontos.",
        nota: "Pistas custam pontos",
        arte: "#D9533B",
        modo: "normal",
        Arte: IlustracaoNormal,
    },
];

/**
 * A escolha do modo, logo depois da introdução e antes da abertura. Três cartões, cada um com o que muda.
 * Dá para trocar de novo na tela da fase, entre uma tarefa e outra.
 */
export default function Modo({
    modos,
    atual,
    primeiraFase,
    proximo = "/abertura",
    jaEscolheu = false,
    sugerido = null,
}: Props) {
    const [escolhido, setEscolhido] = useState<ModoDeJogo>(sugerido ?? atual);
    const [enviando, setEnviando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);
    const { jogador } = usePage<PropsCompartilhadas>().props;
    const ext = EXTENSAO_DA_FASE[primeiraFase];
    const prefixo = useId();
    const [escolhendoSozinho, setEscolhendoSozinho] = useState(jaEscolheu || sugerido !== null);
    const titulo = useRef<HTMLHeadingElement>(null);
    const veioDaPergunta = useRef(false);

    // Ao trocar a pergunta pelos cartões, o foco vai para o título novo (quem usa leitor de tela ou teclado não fica perdido).
    useEffect(() => {
        if (escolhendoSozinho && veioDaPergunta.current) {
            titulo.current?.focus();
        }
    }, [escolhendoSozinho]);

    const responder = async (modo: ModoDeJogo) => {
        setEnviando(true);
        setErro(null);
        try {
            await escolherModo(modo);
            router.visit(proximo);
        } catch (e) {
            setErro(
                e instanceof Error
                    ? e.message
                    : "Não foi possível guardar o modo.",
            );
            setEnviando(false);
        }
    };

    /** Sem modo é o Passeio: vai direto, sem gravar modo. Quem ainda não entrou vira visitante antes (o Passeio pede sessão). */
    const escolherResposta = (modo?: ModoDeJogo) => {
        if (modo) {
            void responder(modo);
        } else if (jogador) {
            router.visit("/passeio");
        } else {
            router.post("/visitante", { volta: "/passeio" });
        }
    };

    const seguir = async () => {
        setEnviando(true);
        setErro(null);
        try {
            await escolherModo(escolhido);
            router.visit(proximo);
        } catch (e) {
            setErro(
                e instanceof Error
                    ? e.message
                    : "Não foi possível guardar o modo.",
            );
            setEnviando(false);
        }
    };

    return (
        <Layout larga>
            <Head title="Escolha o modo" />
            <div className="entrada modo-tela">
                <ol className="modo-passos" aria-label="Passos da entrada">
                    <li className="ok">
                        <span className="modo-passo-n">1</span>
                        <span className="modo-passo-nome"> · Introdução</span>
                    </li>
                    <li className="at" aria-current="step">
                        <span className="modo-passo-n">2</span>
                        <span className="modo-passo-nome"> · Seu ritmo</span>
                    </li>
                    <li>
                        <span className="modo-passo-n">3</span>
                        <span className="modo-passo-nome"> · Abertura</span>
                    </li>
                </ol>
                {!escolhendoSozinho ? (
                    <section
                        className="modo-pergunta"
                        aria-labelledby={`${prefixo}-pergunta`}
                    >
                        <h1 id={`${prefixo}-pergunta`}>Você já programou?</h1>
                        <p className="suave modo-explica">
                            Só para ajustar o jogo ao seu ritmo. Dá para mudar
                            de ideia depois.
                        </p>
                        <div className="modo-respostas">
                            {RESPOSTAS.map((r, i) => (
                                <button
                                    key={r.pilula}
                                    type="button"
                                    className="modo-resposta"
                                    style={{ "--arte": r.arte } as CSSProperties}
                                    disabled={enviando}
                                    aria-describedby={`${prefixo}-r${i + 1}`}
                                    onClick={() => escolherResposta(r.modo)}
                                >
                                    <span className="modo-resposta-arte">
                                        <r.Arte />
                                        <span className="modo-pilula modo-pilula-arte" aria-hidden="true">
                                            {r.pilula}
                                        </span>
                                    </span>
                                    <span className="modo-resposta-txt">
                                        <span className="modo-pilula" aria-hidden="true">
                                            {r.pilula}
                                        </span>
                                        <span className="modo-resposta-titulo">
                                            {r.titulo}
                                        </span>
                                        <span
                                            className="modo-resposta-explica"
                                            id={`${prefixo}-r${i + 1}`}
                                        >
                                            {r.explica}
                                        </span>
                                    </span>
                                    <span className="modo-resposta-rodape">
                                        <span className="modo-nota">{r.nota}</span>
                                        <span className="entrada-btn modo-escolher" aria-hidden="true">
                                            Escolher
                                            <Seta cor="#FFB23E" />
                                        </span>
                                    </span>
                                </button>
                            ))}
                        </div>
                        <p className="modo-passeio-aviso mono">
                            O Passeio não vale pontos nem ranking.
                        </p>
                        {erro && (
                            <p className="aviso-erro" role="alert">
                                {erro}
                            </p>
                        )}
                        <div className="modo-rodape">
                            {!jaEscolheu && (
                                <Link href="/introducao" className="entrada-btn sec modo-voltar">
                                    ← Voltar
                                </Link>
                            )}
                            <button
                                type="button"
                                className="modo-link"
                                onClick={() => {
                                    veioDaPergunta.current = true;
                                    setEscolhendoSozinho(true);
                                }}
                            >
                                Prefiro escolher o modo eu mesmo
                            </button>
                        </div>
                    </section>
                ) : (
                    <>
                        {/* O arquivo que vem a seguir: a mesma linha "hello.ext · ano" do início e das cenas. */}
                        {ext && (
                            <p className="modo-a-seguir mono">
                                a seguir: hello
                                <span style={{ color: corDaFase[primeiraFase] }}>
                                    .{ext.ext}
                                </span>{" "}
                                <span className="suave">· {ext.ano}</span>
                            </p>
                        )}
                        <fieldset className="modo-escolha">
                            <legend>
                                <h1 ref={titulo} tabIndex={-1}>
                                    Como você quer jogar?
                                </h1>
                            </legend>
                            <p className="suave modo-explica">
                                Dá para trocar entre uma tarefa e outra, nunca
                                no meio de uma etapa que já começou. O número é
                                o multiplicador dos pontos.
                            </p>
                            {sugerido && (
                                <p className="modo-sugerido" role="note">
                                    Depois do Passeio, o modo{" "}
                                    {modos.find((m) => m.id === sugerido)?.nome}{" "}
                                    costuma ser o melhor começo. Já deixamos
                                    ele marcado, mas a escolha é sua.
                                </p>
                            )}
                            <div className="modo-colunas">
                                {modos.map((m) => (
                                    <label
                                        key={m.id}
                                        className={`modo-coluna modo-coluna-${m.id}${escolhido === m.id ? " escolhido" : ""}`}
                                    >
                                        {/* O nome do radio é só o nome do modo; a descrição (para quem e o que muda) vem por aria-describedby. */}
                                        <input
                                            type="radio"
                                            name="modo"
                                            value={m.id}
                                            checked={escolhido === m.id}
                                            onChange={() => setEscolhido(m.id)}
                                            aria-labelledby={`${prefixo}-${m.id}-nome`}
                                            aria-describedby={`${prefixo}-${m.id}-para ${prefixo}-${m.id}-muda`}
                                        />
                                        {/* O estado também em texto, não só na cor da coluna. */}
                                        <span
                                            className="modo-marca mono"
                                            aria-hidden="true"
                                        >
                                            {escolhido === m.id
                                                ? "(•) escolhido"
                                                : "( )"}
                                        </span>
                                        <span className="modo-multiplicador mono">
                                            {MULTIPLICADOR_DO_MODO[m.id]}
                                        </span>
                                        <span
                                            className="modo-nome"
                                            id={`${prefixo}-${m.id}-nome`}
                                        >
                                            {m.nome}
                                        </span>
                                        <span
                                            className="modo-para"
                                            id={`${prefixo}-${m.id}-para`}
                                        >
                                            {m.para_quem}
                                        </span>
                                        <span className="modo-muda-titulo mono suave">
                                            o que muda
                                        </span>
                                        <ul
                                            className="modo-muda"
                                            id={`${prefixo}-${m.id}-muda`}
                                        >
                                            {m.muda.map((item) => (
                                                <li key={item}>{item}</li>
                                            ))}
                                        </ul>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                        {erro && (
                            <p className="aviso-erro" role="alert">
                                {erro}
                            </p>
                        )}
                        <div className="modo-acao">
                            <button
                                type="button"
                                className="modo-seguir"
                                onClick={() => void seguir()}
                                disabled={enviando}
                            >
                                {enviando
                                    ? "Guardando…"
                                    : `Começar no modo ${modos.find((m) => m.id === escolhido)?.nome ?? ""}`}
                            </button>
                        </div>
                    </>
                )}
            </div>
        </Layout>
    );
}
