import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as TeclaDoReact, ReactNode } from 'react';

import { VisualmenteOculto } from '../componentes';
import BotaoSom from '../cutscenes/comum/BotaoSom';
import CartaoQuemFoi from './CartaoQuemFoi';
import './dialogo.css';
import Retrato from './retratos/Retrato';
import {
    corLegivelSobre,
    efeitosDoNo,
    ehNoDeEscolha,
    estadoInicial,
    eventoDePalco,
    historicoDeFalas,
    mapaDeNos,
    nomeDoFalante,
    personagemDe,
    reducerDoDialogo,
    retomar,
} from './roteiro';
import type { CenaDeNo, EfeitoVisual, EscolhaFeita, EventoDePalco, ProgressoSalvo, Roteiro } from './tipos';
import { useMaquinaDeEscrever } from './useMaquinaDeEscrever';

export interface EstadoParaSalvar {
    no: string;
    escolhas: EscolhaFeita[];
    concluido: boolean;
}

export interface DialogoProps {
    roteiro: Roteiro;
    reduzirMovimento: boolean;
    /** Onde o jogador parou, para retomar. */
    inicial?: ProgressoSalvo | null;
    /** Verdadeiro durante a 'ida': o palco aparece sozinho e a fala espera. */
    oculto?: boolean;
    /** O palco: fica atrás da caixa de fala e recebe os efeitos de tela. */
    children?: ReactNode;
    /** Texto do botão no último nó (por exemplo "Começar C"). */
    rotuloFinal?: string;
    /**
     * Efeitos de tela (tremer, piscar, zoom, interjeição) que o palco desenha na cena do nó. O motor desenha
     * só o que ficar de fora, para cada efeito ter um dono só (contrato em cutscenes/palco.ts).
     * Sem isto, o motor desenha todos, como no palco provisório.
     */
    efeitosDoPalco?(cena: CenaDeNo): readonly EfeitoVisual[];
    /** Chamado a cada nó mostrado, para o palco reagir. */
    onNo?(evento: EventoDePalco): void;
    /** Chamado quando o estado muda: serve para gravar onde o jogador parou. */
    onProgresso?(estado: EstadoParaSalvar): void;
    /** O próximo nó é de outra cena (saída → chegada, chegada → cartões). */
    onMudancaDeCena?(de: CenaDeNo, para: CenaDeNo): void;
    /** O jogador passou do último nó, ou pulou tudo. */
    onFim(): void;
}

const PAUSA_MS = 700;

export default function Dialogo(props: DialogoProps) {
    const { roteiro, children } = props;
    if (!roteiro.nos.some((n) => n.id === roteiro.inicio)) {
        return (
            <section className="dialogo" aria-label="Diálogo">
                <div className="dialogo-tela">{children}</div>
                <p role="alert" className="dialogo-erro">
                    Este diálogo não pôde ser carregado.
                </p>
            </section>
        );
    }
    return <DialogoAtivo {...props} />;
}

function DialogoAtivo({
    roteiro,
    reduzirMovimento,
    inicial,
    oculto = false,
    children,
    rotuloFinal = 'Continuar',
    efeitosDoPalco,
    onNo,
    onProgresso,
    onMudancaDeCena,
    onFim,
}: DialogoProps) {
    const nos = useMemo(() => mapaDeNos(roteiro), [roteiro]);
    const reducer = useMemo(() => reducerDoDialogo(nos), [nos]);
    const [estado, despachar] = useReducer(reducer, undefined, () =>
        (inicial ? retomar(roteiro, inicial.no, inicial.escolhas) : null) ?? estadoInicial(roteiro),
    );
    const no = nos.get(estado.atual) ?? roteiro.nos[0];
    const [historicoAberto, setHistoricoAberto] = useState(false);

    const efeitos = efeitosDoNo(no);
    const pausa = !reduzirMovimento && efeitos.some((e) => e.tipo === 'pausa');
    const maquina = useMaquinaDeEscrever(no.texto, {
        ativo: !oculto,
        instantaneo: reduzirMovimento,
        atrasoMs: pausa ? PAUSA_MS : 0,
    });

    // Callbacks do pai sem refazer os efeitos a cada renderização.
    const chamadas = useRef({ onNo, onProgresso, onMudancaDeCena, onFim });
    useEffect(() => {
        chamadas.current = { onNo, onProgresso, onMudancaDeCena, onFim };
    });
    const encerrou = useRef(false);

    // O palco recebe um evento a cada nó mostrado (não durante a ida).
    useEffect(() => {
        if (!oculto) {
            chamadas.current.onNo?.(eventoDePalco(no));
        }
        // Um evento por nó mostrado.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [no.id, oculto]);

    useEffect(() => {
        chamadas.current.onProgresso?.({ no: estado.atual, escolhas: estado.escolhas, concluido: estado.terminou });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [estado.atual, estado.terminou]);

    const encerrar = useCallback(() => {
        if (encerrou.current) {
            return;
        }
        encerrou.current = true;
        despachar({ tipo: 'pular' });
        chamadas.current.onFim();
    }, []);

    const mostraEscolhas = ehNoDeEscolha(no) && maquina.completo && !oculto && !estado.terminou;
    const ultimo = !ehNoDeEscolha(no) && no.vai_para === null;

    const irPara = useCallback(
        (destino: string | null, acao: () => void) => {
            const proximo = destino === null ? undefined : nos.get(destino);
            if (proximo && proximo.cena !== no.cena) {
                chamadas.current.onMudancaDeCena?.(no.cena, proximo.cena);
            }
            acao();
        },
        [nos, no.cena],
    );

    const avancar = useCallback(() => {
        if (oculto || estado.terminou) {
            return;
        }
        if (!maquina.completo) {
            maquina.completar();
            return;
        }
        if (ehNoDeEscolha(no)) {
            return;
        }
        if (no.vai_para === null) {
            encerrar();
            return;
        }
        irPara(no.vai_para, () => despachar({ tipo: 'avancar' }));
    }, [oculto, estado.terminou, maquina, no, encerrar, irPara]);

    const escolher = useCallback(
        (indice: number) => {
            if (!ehNoDeEscolha(no) || !mostraEscolhas || !no.escolhas[indice]) {
                return;
            }
            irPara(no.escolhas[indice].vai_para, () => despachar({ tipo: 'escolher', indice }));
        },
        [no, mostraEscolhas, irPara],
    );

    // Teclado: Enter, Espaço ou → avançam; 1 a 3 escolhem; ↑ e ↓ andam pelas opções; H abre o histórico; Esc fecha o histórico ou pula tudo.
    const botoesDeEscolha = useRef<Array<HTMLButtonElement | null>>([]);
    useEffect(() => {
        const aoTeclar = (e: KeyboardEvent) => {
            if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) {
                return;
            }
            const alvo = e.target instanceof Element ? e.target : null;
            const digitando = alvo?.closest('input, textarea, select, [contenteditable="true"]');
            // H abre e fecha o histórico das falas.
            if ((e.key === 'h' || e.key === 'H') && !digitando) {
                e.preventDefault();
                setHistoricoAberto((v) => !v);
                return;
            }
            if (historicoAberto) {
                if (e.key === 'Escape') {
                    setHistoricoAberto(false);
                }
                return;
            }
            if (oculto || estado.terminou) {
                return;
            }
            // Esc pula tudo (na ida, a animação trata o Esc sozinha). Sobre uma escolha, só tira o foco dela.
            if (e.key === 'Escape') {
                if (!alvo?.closest('.dialogo-escolha')) {
                    encerrar();
                }
                return;
            }
            const interativo = alvo?.closest('button, a, input, textarea, select, [role="button"], [contenteditable="true"]');

            if (mostraEscolhas && ehNoDeEscolha(no)) {
                const total = no.escolhas.length;
                const numero = Number(e.key);
                if (Number.isInteger(numero) && numero >= 1 && numero <= total) {
                    e.preventDefault();
                    escolher(numero - 1);
                } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    const atual = botoesDeEscolha.current.findIndex((b) => b === document.activeElement);
                    const passo = e.key === 'ArrowDown' ? 1 : -1;
                    const proximo = atual < 0 ? 0 : (atual + passo + total) % total;
                    botoesDeEscolha.current[proximo]?.focus();
                } else if ((e.key === 'Enter' || e.key === ' ') && !interativo) {
                    e.preventDefault();
                    botoesDeEscolha.current[0]?.focus();
                }
                return;
            }
            if (interativo) {
                return;
            }
            if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
                e.preventDefault();
                avancar();
            }
        };
        window.addEventListener('keydown', aoTeclar);
        return () => window.removeEventListener('keydown', aoTeclar);
    }, [historicoAberto, oculto, estado.terminou, mostraEscolhas, no, escolher, avancar, encerrar]);

    // As opções acabaram de aparecer: o foco vai para a primeira.
    useEffect(() => {
        if (mostraEscolhas) {
            botoesDeEscolha.current[0]?.focus();
        }
    }, [mostraEscolhas, no.id]);

    const falante = no.falante;
    const personagem = personagemDe(roteiro, falante);
    const nome = nomeDoFalante(roteiro, falante);
    const cor = falante === 'voce' ? '#FFB23E' : (personagem?.cor ?? '#B9BCC8');
    const comRetrato = personagem !== undefined;
    const pessoa = no.cartao ? roteiro.quem_foi.find((q) => q.id === no.cartao) : undefined;
    // Cada efeito tem um dono só: o que o palco declara cobrir, o motor não desenha (nem parado, no movimento reduzido).
    const doPalco = efeitosDoPalco?.(no.cena) ?? [];
    const interjeicao = doPalco.includes('interjeicao') ? undefined : efeitos.find((e) => e.tipo === 'interjeicao');
    const animar = !reduzirMovimento && !oculto;
    const tem = (tipo: EfeitoVisual) => animar && !doPalco.includes(tipo) && efeitos.some((e) => e.tipo === tipo);
    // Dois nomes de animação idênticos, alternados por nó, para o mesmo efeito tocar de novo em nós seguidos.
    const paridade = estado.historico.length % 2 === 0 ? 'a' : 'b';
    const historico = historicoDeFalas(roteiro, nos, estado);

    const textoParaLeitor = [nome, no.acao, no.texto].filter(Boolean).join('. ').replace(/\.\. /g, '. ');
    const textoDoBotao = !maquina.completo ? 'Mostrar tudo' : ultimo ? rotuloFinal : 'Continuar';

    const estiloDaCaixa = { '--cor-falante': cor } as CSSProperties;

    return (
        <section className="dialogo" aria-label="Diálogo" data-oculto={oculto || undefined}>
            <div
                className="dialogo-tela"
                data-tremer={tem('tremer') ? paridade : undefined}
                data-zoom={tem('zoom') ? paridade : undefined}
            >
                <div className="dialogo-palco">{children}</div>

                {tem('piscar') ? <div key={`piscar-${no.id}`} className="dialogo-piscar" aria-hidden="true" /> : null}
                {interjeicao && animar ? (
                    <div key={`interjeicao-${no.id}`} className="dialogo-interjeicao" aria-hidden="true">
                        {interjeicao.valor}
                    </div>
                ) : null}

                {!oculto ? (
                    <div className="dialogo-frente">
                        {pessoa && no.midia ? <CartaoQuemFoi pessoa={pessoa} midia={no.midia} /> : null}

                        {mostraEscolhas && ehNoDeEscolha(no) ? (
                            <div className="dialogo-escolhas" role="group" aria-label="Sua resposta">
                                {no.escolhas.map((opcao, i) => (
                                    <button
                                        key={opcao.texto}
                                        ref={(el) => {
                                            botoesDeEscolha.current[i] = el;
                                        }}
                                        type="button"
                                        className="dialogo-escolha"
                                        aria-keyshortcuts={String(i + 1)}
                                        onClick={() => escolher(i)}
                                        onKeyDown={(e: TeclaDoReact<HTMLButtonElement>) => {
                                            if (e.key === 'Escape') {
                                                e.currentTarget.blur();
                                            }
                                        }}
                                    >
                                        <span className="dialogo-escolha__numero" aria-hidden="true">
                                            {i + 1}
                                        </span>
                                        {opcao.texto}
                                    </button>
                                ))}
                            </div>
                        ) : null}

                        {/* O clique em qualquer ponto da caixa avança; o botão "Continuar" é o caminho do teclado. */}
                        <div
                            className="dialogo-caixa"
                            style={estiloDaCaixa}
                            data-falante={falante === 'narracao' ? 'narracao' : falante === 'voce' ? 'voce' : 'personagem'}
                            data-emocao={no.emocao}
                            onClick={avancar}
                        >
                            {comRetrato && personagem ? (
                                <div className="dialogo-retrato">
                                    <Retrato
                                        personagemId={personagem.id}
                                        nome={personagem.nome}
                                        cor={personagem.cor}
                                        emocao={no.emocao}
                                        falando={!maquina.completo}
                                        tamanho={112}
                                    />
                                </div>
                            ) : null}
                            <div className="dialogo-corpo">
                                {nome ? (
                                    <span
                                        className="dialogo-nome"
                                        style={{ background: cor, color: corLegivelSobre(cor) }}
                                    >
                                        {nome}
                                    </span>
                                ) : null}
                                {interjeicao && !animar ? <p className="dialogo-interjeicao-fixa">{interjeicao.valor}</p> : null}
                                {no.acao ? (
                                    <p className="dialogo-acao">
                                        <em>{no.acao}</em>
                                    </p>
                                ) : null}
                                {/* Digitar caractere por caractere não deve ser lido: o leitor recebe a fala inteira de uma vez. */}
                                <p className="dialogo-texto" data-testid="dialogo-texto" aria-hidden="true">
                                    {maquina.visivel}
                                </p>
                                <VisualmenteOculto role="status">{textoParaLeitor}</VisualmenteOculto>
                            </div>
                            <button type="button" className="dialogo-avancar" disabled={estado.terminou}>
                                {textoDoBotao}
                                <span aria-hidden="true"> ▶</span>
                            </button>
                        </div>
                    </div>
                ) : null}
            </div>

            <div className="dialogo-controles">
                {/* O único botão de som do jogo: vale para todas as cenas e fica aqui também durante a ida. */}
                <BotaoSom icone />
                <button
                    type="button"
                    className="dialogo-ferramenta dialogo-ferramenta--historico"
                    aria-label="Histórico das falas"
                    aria-keyshortcuts="H"
                    aria-expanded={historicoAberto}
                    aria-controls="dialogo-historico"
                    title="Histórico (H)"
                    onClick={() => setHistoricoAberto((v) => !v)}
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M5 6h14M5 12h14M5 18h9" />
                    </svg>
                </button>
                {/* Durante a ida, quem pula é a própria animação (faixa de baixo e Esc). */}
                {!oculto ? (
                    <button
                        type="button"
                        className="dialogo-ferramenta"
                        aria-label="Pular tudo"
                        aria-keyshortcuts="Escape"
                        title="Pular (Esc)"
                        onClick={encerrar}
                        disabled={estado.terminou}
                    >
                        Pular
                    </button>
                ) : null}
            </div>

            {historicoAberto ? (
                <div id="dialogo-historico" className="dialogo-historico" role="region" aria-label="Histórico das falas">
                    <button type="button" className="dialogo-ferramenta" autoFocus onClick={() => setHistoricoAberto(false)}>
                        Fechar histórico
                    </button>
                    {historico.length === 0 ? <p className="dialogo-historico__vazio">Ainda não há falas.</p> : null}
                    <ol>
                        {historico.map((linha) => (
                            <li key={linha.chave} data-voce={linha.voce || undefined}>
                                {linha.nome ? <strong>{linha.nome}: </strong> : null}
                                {linha.texto}
                            </li>
                        ))}
                    </ol>
                </div>
            ) : null}
        </section>
    );
}
