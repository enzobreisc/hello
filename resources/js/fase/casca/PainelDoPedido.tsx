import { Link } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { BotaoDaConversa } from '../Comum';
import ContadorDeTentativas from '../ContadorDeTentativas';
import { estadoDaEtapa } from '../Etapas';
import type { ConfigDaEpoca } from '../epocas';
import GuiaDaLinguagem from '../GuiaDaLinguagem';
import { useMesaDaFase } from '../mesa/contexto';
import PassosGuiados from '../PassosGuiados';
import Pistas from '../Pistas';
import AvisoDeAjuda from '../AvisoDeAjuda';
import SolucaoDaTarefa from '../SolucaoDaTarefa';
import type { Jogo } from '../useJogo';
import '../apoio.css';

interface Props {
    jogo: Jogo;
    config: ConfigDaEpoca;
    logado: boolean;
    pistasAbertas: boolean;
    onPistas: (aberta: boolean) => void;
    /** Conteúdo próprio da fase, depois das etapas e dos botões (ex.: as tabelas do banco em SQL). */
    extra?: ReactNode;
}

/** A etapa que acabou de ser vencida nesta tarefa (some ao trocar de tarefa): o sinal que o jogador vê ao passar de etapa. */
export function useEtapaVencida(tarefa: string, feitas: number): number | null {
    const [vencida, setVencida] = useState<number | null>(null);
    const anterior = useRef({ tarefa, feitas });
    useEffect(() => {
        if (anterior.current.tarefa !== tarefa) {
            setVencida(null);
        } else if (feitas > anterior.current.feitas) {
            setVencida(feitas);
        }
        anterior.current = { tarefa, feitas };
    }, [tarefa, feitas]);
    return vencida;
}

/**
 * A coluna do pedido: quem pediu, o título, o texto, as etapas e os três botões de apoio (conversa, pista, manual).
 * Só o pedido mora aqui; resultado e erros vão para o console.
 */
export default function PainelDoPedido({ jogo, config, logado, pistasAbertas, onPistas, extra }: Props) {
    const { tarefa } = jogo;
    const mesa = useMesaDaFase();
    const pedido = mesa?.pedido ?? null;
    const de = pedido && 'papel' in pedido.de ? pedido.de : null;
    const progresso = jogo.progressoDe(tarefa.id);
    const concluida = progresso.concluida;
    const dif = jogo.dificuldade;
    const feitas = concluida ? tarefa.etapas.length : Math.min(progresso.etapas, tarefa.etapas.length);
    const atual = tarefa.etapas.find((e) => estadoDaEtapa(e, progresso.etapas, concluida) === 'atual');
    const vencida = useEtapaVencida(tarefa.id, feitas);
    const comPistas = logado && jogo.modo !== 'dificil' && jogo.dicas.total > 0 && !(concluida && jogo.dicas.liberadas.length === 0);

    return (
        <div className="casca-pedido-miolo">
            <header>
                <p className="casca-rotulo">
                    {pedido ? (
                        <>
                            <span className="pedido-ponto" style={{ background: de?.cor }} aria-hidden="true" />
                            Pedido de {de?.nome ?? 'você'}
                        </>
                    ) : (
                        'Pedido'
                    )}
                </p>
                <h2 className="casca-titulo">{tarefa.nome}</h2>
                {tarefa.chefe && <span className="selo-chefe">desafio de fase</span>}
            </header>

            <div className="enunciado">
                <p className="enunciado-texto">{pedido ? pedido.pedido : tarefa.enunciado || tarefa.desc}</p>
                {mesa?.pedidoDaDemanda && (
                    <details className="pedido-demanda">
                        <summary>A demanda inteira</summary>
                        <p>{mesa.pedidoDaDemanda}</p>
                    </details>
                )}
                {dif?.desafio_extra && (
                    <p className="desafio-extra">
                        <strong>Desafio extra (Difícil):</strong> {dif.desafio_extra}
                    </p>
                )}
                {tarefa.historia && (
                    <details className="historia">
                        <summary>A história</summary>
                        <p>{tarefa.historia}</p>
                    </details>
                )}
            </div>

            <section aria-label="Etapas">
                <p className="casca-rotulo">Etapas</p>
                <ol className="casca-etapas" aria-label={`${feitas} de ${tarefa.etapas.length} etapas concluídas`}>
                    {tarefa.etapas.map((e) => {
                        const estado = estadoDaEtapa(e, progresso.etapas, concluida);
                        return (
                            <li key={e.n} className={`casca-etapa casca-etapa-${estado}`} aria-current={estado === 'atual' ? 'step' : undefined}>
                                <i aria-hidden="true">{estado === 'feita' ? '✓' : e.n}</i>
                                <span>
                                    <span className="visualmente-oculto">Etapa {e.n}, {estado === 'feita' ? 'concluída' : estado === 'atual' ? 'em andamento' : 'adiante'}: </span>
                                    {e.titulo}
                                </span>
                            </li>
                        );
                    })}
                </ol>
                {vencida !== null && (
                    <p className="etapa-vencida" role="status">
                        <span aria-hidden="true">✓ </span>
                        Etapa {vencida} concluída{atual ? `. Agora a etapa ${atual.n}: ${atual.titulo}.` : '. Tarefa completa.'}
                    </p>
                )}
                {atual && <p className="etapa-objetivo">{atual.objetivo}</p>}
            </section>

            {jogo.modo === 'dificil' && !concluida && progresso.tentativas && <ContadorDeTentativas tentativas={progresso.tentativas} />}

            <div className="casca-apoio">
                {mesa?.pedido && <BotaoDaConversa naoLidas={mesa.naoLidas} onAbrir={() => mesa.abrirMesa()} />}
                {comPistas && (
                    <button type="button" className="botao-era vazado" onClick={() => onPistas(!pistasAbertas)} aria-expanded={pistasAbertas} aria-controls="casca-pistas">
                        Pista {jogo.dicas.liberadas.length}/{jogo.dicas.total}
                    </button>
                )}
                <button type="button" className="botao-era vazado" onClick={() => jogo.setDocAberto(true)} aria-haspopup="dialog">
                    {config.rotuloDoc}
                </button>
            </div>

            {comPistas && pistasAbertas && (
                <div id="casca-pistas">
                    <Pistas dicas={jogo.dicas} erro={jogo.pistaErro} onLiberar={jogo.liberarPista} modo={jogo.modo} concluida={concluida} etapaAtual={atual?.n ?? tarefa.etapas.length} totalDeEtapas={tarefa.etapas.length} />
                </div>
            )}

            <AvisoDeAjuda comAjuda={progresso.com_ajuda === true} concluida={concluida} />
            {jogo.modo === 'facil' && dif?.facil && !concluida && <PassosGuiados tarefa={tarefa.id} conteudo={dif.facil} etapa={jogo.etapaAtual} />}
            {logado && dif?.guia && dif.linguagem && jogo.modo !== 'dificil' && (
                <GuiaDaLinguagem linguagem={dif.linguagem} tarefa={tarefa.id} abertoPorPadrao={jogo.modo === 'facil'} glossarioDaTarefa={dif.facil?.glossario} />
            )}
            {logado && jogo.modo === 'facil' && !concluida && (
                <SolucaoDaTarefa
                    falhas={progresso.falhas_na_etapa ?? 0}
                    disponivel={progresso.ajuda_final_disponivel === true}
                    comAjuda={progresso.com_ajuda === true}
                    solucao={jogo.solucao}
                    erro={jogo.solucaoErro}
                    onVer={jogo.verSolucao}
                />
            )}
            {extra}
            <p className="casca-rodape-pedido">
                <Link href="/spec">Sobre o jogo</Link>
            </p>
        </div>
    );
}
