import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as TeclaDoReact, ReactNode } from 'react';

import { VisualmenteOculto } from '../componentes';
import BotaoSom from '../cutscenes/comum/BotaoSom';
import { ContextoDaConversa, type Conversa, type PontoNaTela, type Projecao } from '../cutscenes/comum/conversa';
import CartaoQuemFoi from './CartaoQuemFoi';
import { dicasDoRoteiro, dicasDoTexto } from './dicas';
import './dialogo.css';
import { caminhoDaCena, enquadrar } from './enquadramento';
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
    podeVoltarEscolha,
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

    // Câmera da conversa: quem está em cena e o plano. O palco que sabe onde cada um fica publica a projeção.
    const caminho = useMemo(() => caminhoDaCena(estado.historico, nos, no), [estado.historico, nos, no]);
    const enquadramento = useMemo(() => enquadrar(roteiro, caminho, no), [roteiro, caminho, no]);
    const [projecao, setProjecao] = useState<Projecao | null>(null);
    const conversa = useMemo<Conversa>(
        () => ({ ...enquadramento, falando: !maquina.completo && !oculto, reduzir: reduzirMovimento, publicar: setProjecao }),
        [enquadramento, maquina.completo, oculto, reduzirMovimento],
    );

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

    // Dicas de jargão do roteiro (só os termos que a fala usa de fato).
    const dicas = dicasDoTexto(no.texto, dicasDoRoteiro(roteiro.id));
    const textoParaLeitor = [nome, no.acao, no.texto].filter(Boolean).join('. ').replace(/\.\. /g, '. ');
    const textoDoBotao = !maquina.completo ? 'Mostrar tudo' : ultimo ? rotuloFinal : 'Continuar';

    const estiloDaCaixa = { '--cor-falante': cor } as CSSProperties;

    // Em cena: o balão encosta em quem fala; a narração vira legenda. Sem projeção, a caixa de baixo de sempre.
    const emCena = projecao !== null && !oculto;
    const ancora = enquadramento.plano === 'tela' ? 'hello' : falante;
    const ponto = emCena && falante !== 'narracao' ? projecao.pontos[ancora] : undefined;
    // recado gravado de outra época fala com a voz daquele ano ("de um arquivo de 1985")
    const anoDoRecado = /arquivo de (\d{4})/i.exec(no.acao ?? '')?.[1];
    const ano = anoDoRecado ? Number(anoDoRecado) : no.cena === 'saida' ? roteiro.de_ano : roteiro.para_ano;
    const vozDoHello = ancora === 'hello' ? (ano <= 1989 ? 'fosforo' : ano <= 2010 ? 'mensageiro' : 'agente') : undefined;

    const corpoDaFala = (
        <>
            {nome ? (
                <span className="dialogo-nome" style={{ background: cor, color: corLegivelSobre(cor) }}>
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
            {maquina.completo && dicas.length > 0 ? (
                <ul className="dialogo-dicas" aria-label="Dicas de termos">
                    {dicas.map((dica) => (
                        <li key={dica}>{dica}</li>
                    ))}
                </ul>
            ) : null}
            <VisualmenteOculto role="status">{textoParaLeitor}</VisualmenteOculto>
        </>
    );
    // Depois de uma resposta, dá para voltar à pergunta e responder de novo (a escolha anterior é desfeita).
    const podeVoltar = !oculto && !ehNoDeEscolha(no) && podeVoltarEscolha(estado, nos);
    // Com opções na tela, quem avança é a escolha: um "Continuar" que não faz nada só confunde.
    const botaoAvancar =
        ehNoDeEscolha(no) && maquina.completo && !estado.terminou ? null : (
            <>
                {podeVoltar ? (
                    <button
                        type="button"
                        className="dialogo-voltar"
                        onClick={(e) => {
                            // O clique não pode chegar à caixa, que avança a fala.
                            e.stopPropagation();
                            despachar({ tipo: 'voltar' });
                        }}
                    >
                        <span aria-hidden="true">‹ </span>Voltar à pergunta
                    </button>
                ) : null}
                <button type="button" className="dialogo-avancar" disabled={estado.terminou}>
                    {textoDoBotao}
                    <span aria-hidden="true"> ▶</span>
                </button>
            </>
        );

    return (
        <ContextoDaConversa.Provider value={conversa}>
        <section className="dialogo" aria-label="Diálogo" data-oculto={oculto || undefined} data-modo={emCena ? 'cena' : undefined}>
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

                {/* Em cena, um clique em qualquer ponto do quadro avança. */}
                {emCena ? <div className="dialogo-clique" aria-hidden="true" onClick={avancar} /> : null}

                {ponto && projecao ? (
                    <Balao
                        key={`${no.cena}-${ancora}`}
                        ponto={ponto}
                        projecao={projecao}
                        cor={cor}
                        voz={vozDoHello}
                        chave={no.id}
                        reduzir={reduzirMovimento}
                        onClick={avancar}
                    >
                        {corpoDaFala}
                        {botaoAvancar}
                    </Balao>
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

                        {ponto ? null : (
                            /* O clique em qualquer ponto da caixa avança; o botão "Continuar" é o caminho do teclado. */
                            <div
                                className="dialogo-caixa"
                                style={estiloDaCaixa}
                                data-falante={falante === 'narracao' ? 'narracao' : falante === 'voce' ? 'voce' : 'personagem'}
                                data-emocao={no.emocao}
                                onClick={avancar}
                            >
                                {comRetrato && personagem && !emCena ? (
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
                                <div className="dialogo-corpo">{corpoDaFala}</div>
                                {botaoAvancar}
                            </div>
                        )}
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
                        className="dialogo-ferramenta dialogo-ferramenta--pular"
                        aria-label="Pular tudo"
                        aria-keyshortcuts="Escape"
                        title="Pular (Esc)"
                        onClick={encerrar}
                        disabled={estado.terminou}
                    >
                        Pular tudo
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
        </ContextoDaConversa.Provider>
    );
}

const MARGEM = 16;
/** Faixa de cima reservada aos controles do canto. */
const TOPO = 84;

/**
 * Balão preso a quem fala. Abre para o lado de dentro do quadro a partir da cabeça (ou da tela do PC)
 * e nunca sai da janela: se não couber em cima, desce, e o rabicho continua apontando para quem fala.
 */
function Balao({
    ponto,
    projecao,
    cor,
    voz,
    chave,
    reduzir,
    onClick,
    children,
}: {
    ponto: PontoNaTela;
    projecao: Projecao;
    cor: string;
    voz?: 'fosforo' | 'mensageiro' | 'agente';
    chave: string;
    reduzir: boolean;
    onClick(): void;
    children: ReactNode;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const { largura: W, altura: H } = projecao;
    const largura = Math.round(Math.min(620, Math.max(300, W * 0.32), W - MARGEM * 2));
    const [alturaDoBalao, setAlturaDoBalao] = useState(180);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        const medir = () => setAlturaDoBalao(el.offsetHeight);
        medir();
        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null;
        ro?.observe(el);
        return () => ro?.disconnect();
    }, []);

    const folga = 26;
    let left: number;
    if (ponto.abre === 'direita') left = ponto.x + 8;
    else if (ponto.abre === 'esquerda') left = ponto.x - 8 - largura;
    else left = ponto.x - largura / 2;
    left = Math.min(W - MARGEM - largura, Math.max(MARGEM, left));
    let top = ponto.y - folga - alturaDoBalao;
    const embaixo = !!ponto.abaixo || top < TOPO;
    if (embaixo) top = Math.min(H - MARGEM - alturaDoBalao, ponto.y + folga);
    top = Math.max(TOPO, top);
    // o rabicho nasce na borda do balão mais perto de quem fala
    const raboX = Math.min(largura - 34, Math.max(34, ponto.x - left));

    const estilo = { left, top, width: largura, '--cor-falante': cor, '--rabo-x': `${raboX}px` } as CSSProperties;
    return (
        <div
            ref={ref}
            className="dialogo-balao"
            style={estilo}
            data-voz={voz}
            data-rabo={embaixo ? 'cima' : 'baixo'}
            data-abre={ponto.abre}
            // o rabo em cima, perto da etiqueta do nome: a etiqueta vai para o outro canto
            data-nome={embaixo && raboX < largura * 0.45 ? 'direita' : undefined}
            data-reduzir={reduzir || undefined}
            onClick={onClick}
        >
            <div key={chave} className="dialogo-balao__fala">
                {children}
            </div>
            <svg className="dialogo-balao__rabo" viewBox="0 0 40 30" aria-hidden="true" focusable="false">
                <path d="M2 0 C10 10 14 20 8 30 C22 22 30 12 38 0" />
            </svg>
        </div>
    );
}
