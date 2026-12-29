import { Head, router } from "@inertiajs/react";
import { useEffect, useId, useRef, useState } from "react";

import Layout from "../componentes/Layout";
import { escolherModo } from "../fase/api";
import { MULTIPLICADOR_DO_MODO } from "../fase/modos";
import { corDaFase } from "../tema";
import type { CartaoDeModo, ModoDeJogo } from "../tipos";
import "./modo.css";

interface Props {
    modos: CartaoDeModo[];
    atual: ModoDeJogo;
    primeiraFase: number;
    /** Para onde a escolha leva: a abertura na primeira vez, a fase para quem já começou. */
    proximo?: string;
    /** Já escolheu um modo antes? Só na primeira vez a tela abre com a pergunta. */
    jaEscolheu?: boolean;
}

const EXTENSAO_DA_FASE: Record<number, { ext: string; ano: number }> = {
    1: { ext: "asm", ano: 1985 },
    2: { ext: "c", ano: 1989 },
    3: { ext: "php", ano: 2000 },
    4: { ext: "sql", ano: 2005 },
    5: { ext: "js", ano: 2015 },
    6: { ext: "md", ano: 2026 },
};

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
}: Props) {
    const [escolhido, setEscolhido] = useState<ModoDeJogo>(atual);
    const [enviando, setEnviando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);
    const ext = EXTENSAO_DA_FASE[primeiraFase];
    const prefixo = useId();
    const [escolhendoSozinho, setEscolhendoSozinho] = useState(jaEscolheu);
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
        <Layout>
            <Head title="Escolha o modo" />
            <div className="modo-tela">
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
                            <button
                                type="button"
                                className="modo-resposta"
                                disabled={enviando}
                                aria-describedby={`${prefixo}-r1`}
                                onClick={() => router.visit("/passeio")}
                            >
                                <span className="modo-resposta-titulo">
                                    Nunca. Quero só ver como é.
                                </span>
                                <span
                                    className="modo-resposta-explica"
                                    id={`${prefixo}-r1`}
                                >
                                    Passeio: você vê o código pronto e lê o que
                                    cada parte faz, sem digitar nada.
                                </span>
                            </button>
                            <button
                                type="button"
                                className="modo-resposta"
                                disabled={enviando}
                                aria-describedby={`${prefixo}-r2`}
                                onClick={() => void responder("facil")}
                            >
                                <span className="modo-resposta-titulo">
                                    Um pouco.
                                </span>
                                <span
                                    className="modo-resposta-explica"
                                    id={`${prefixo}-r2`}
                                >
                                    Modo Fácil: código guiado, pistas grátis e a
                                    solução comentada se travar.
                                </span>
                            </button>
                            <button
                                type="button"
                                className="modo-resposta"
                                disabled={enviando}
                                aria-describedby={`${prefixo}-r3`}
                                onClick={() => void responder("normal")}
                            >
                                <span className="modo-resposta-titulo">
                                    Sim, bastante.
                                </span>
                                <span
                                    className="modo-resposta-explica"
                                    id={`${prefixo}-r3`}
                                >
                                    Modo Normal: o jogo como foi desenhado, com
                                    pistas que custam pontos.
                                </span>
                            </button>
                        </div>
                        <p className="modo-passeio-aviso mono suave">
                            O Passeio não vale pontos nem ranking.
                        </p>
                        {erro && (
                            <p className="aviso-erro" role="alert">
                                {erro}
                            </p>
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
                    </section>
                ) : (
                    <>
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
