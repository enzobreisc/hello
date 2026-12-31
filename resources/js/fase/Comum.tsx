import type { ReactNode } from 'react';

import FecharAFase from '../escritorio/FecharAFase';
import type { FaseDoJogo, TarefaDoJogo } from '../tipos';
import { useMesaDaFase } from './mesa/contexto';
import type { ConfigDaEpoca } from './epocas';
import type { Jogo } from './useJogo';
import { ehTraco } from './reprodutor';
import type { Traco } from './reprodutor';
import Etapas from './Etapas';
import Pistas from './Pistas';
import Resultados from './Resultados';
import AvisoDeEnvio from './AvisoDeEnvio';
import BarraDoModo from './BarraDoModo';
import ContadorDeTentativas from './ContadorDeTentativas';
import GuiaDaLinguagem from './GuiaDaLinguagem';
import PassosGuiados from './PassosGuiados';
import ResumoDaTarefa from './ResumoDaTarefa';
import AvisoDeAjuda from './AvisoDeAjuda';
import SolucaoDaTarefa from './SolucaoDaTarefa';

export interface PropsDoLayout {
    fase: FaseDoJogo;
    jogo: Jogo;
    config: ConfigDaEpoca;
    /** Para onde "Fechar a fase" leva: '/viagem/N' ou '/final'. */
    proxima: string;
    logado: boolean;
}

/** O marcador da lista de tarefas: OK feita, >> atual, .. pendente. */
export function marcaDaTarefa(jogo: Jogo, t: TarefaDoJogo, i: number): 'OK' | '>>' | '..' {
    if (jogo.progressoDe(t.id).concluida) return 'OK';
    return i === jogo.indice ? '>>' : '..';
}

export function nomeDaTarefa(t: TarefaDoJogo): string {
    return t.chefe ? `${t.nome} (desafio)` : t.nome;
}

export function tracoDa(jogo: Jogo): Traco | null {
    const e = jogo.resposta?.exemplo;
    return ehTraco(e) ? e : null;
}

/** Os botões de ação, na ordem do protótipo: ação principal, próxima ou fechar a fase. */
export function Acoes({ jogo, config, proxima, logado, children, classe }: Omit<PropsDoLayout, 'fase'> & { children?: ReactNode; classe: string }) {
    const feita = jogo.progressoDe(jogo.tarefa.id).concluida;
    const ultima = jogo.indice === jogo.totalDeTarefas - 1;
    const faseFeita = jogo.faseConcluida || jogo.resposta?.fase_concluida === true;

    return (
        <div className="acoes">
            <button
                type="button"
                className={`${classe} acao-principal`}
                onClick={() => void jogo.executar()}
                disabled={!logado || jogo.enviando || jogo.espera > 0 || jogo.semTentativas}
                aria-keyshortcuts="Control+Enter Meta+Enter"
                aria-busy={jogo.enviando}
            >
                {jogo.enviando ? 'Corrigindo…' : jogo.espera > 0 ? `Espere ${jogo.espera} s` : config.rotuloExecutar}
                {!jogo.enviando && jogo.espera === 0 && <kbd className="atalho">Ctrl+Enter</kbd>}
            </button>
            {feita && !ultima && (
                <button type="button" className={`${classe} acao-proxima`} onClick={jogo.proximaTarefa}>
                    {config.rotuloProxima}
                </button>
            )}
            {faseFeita && (
                <FecharAFase proxima={proxima} rotulo={config.rotuloFechar} classe={`${classe} acao-proxima`} />
            )}
            {children}
        </div>
    );
}

/** Tudo o que fica abaixo do enunciado: avisos, passos, guia, etapas, resultado dos testes, pistas e resumo. */
export function Acompanhamento({ jogo, logado, mostrarEtapas = true }: { jogo: Jogo; logado: boolean; mostrarEtapas?: boolean }) {
    const { tarefa } = jogo;
    const progresso = jogo.progressoDe(tarefa.id);
    const dif = jogo.dificuldade;
    const concluida = progresso.concluida;
    const resumo = jogo.resposta?.resumo ?? (concluida ? { modo: progresso.modo ?? jogo.modo, pontos: progresso.pontos ?? 0, com_ajuda: progresso.com_ajuda === true } : null);

    return (
        <>
            {mostrarEtapas && (
                <Etapas tarefa={tarefa} indice={jogo.indice} total={jogo.totalDeTarefas} concluidas={progresso.etapas} tarefaConcluida={progresso.concluida} />
            )}
            {jogo.modo === 'dificil' && !concluida && progresso.tentativas && <ContadorDeTentativas tentativas={progresso.tentativas} />}
            {jogo.etapaNova !== null && (
                <p className="aviso aviso-info" role="status">
                    Você venceu uma etapa. O código inicial da etapa {jogo.etapaNova} é outro (e troca o que está no editor).{' '}
                    <button type="button" className="aviso-acao" onClick={jogo.carregarEtapa}>
                        Carregar etapa {jogo.etapaNova}
                    </button>
                </p>
            )}
            <AvisoDeAjuda comAjuda={progresso.com_ajuda === true} concluida={concluida} />
            {jogo.modo === 'facil' && dif?.facil && !concluida && <PassosGuiados tarefa={tarefa.id} conteudo={dif.facil} etapa={jogo.etapaAtual} />}
            {logado && dif?.guia && dif.linguagem && jogo.modo !== 'dificil' && (
                <GuiaDaLinguagem linguagem={dif.linguagem} tarefa={tarefa.id} abertoPorPadrao={jogo.modo === 'facil'} glossarioDaTarefa={dif.facil?.glossario} />
            )}
            {jogo.resposta && <Resultados tarefa={tarefa} resposta={jogo.resposta} />}
            {concluida && resumo && <ResumoDaTarefa resumo={resumo} modoAtual={jogo.preferencia} foraDoRanking={rodaNoNavegador(jogo)} />}
            {logado && <Pistas dicas={jogo.dicas} erro={jogo.pistaErro} onLiberar={jogo.liberarPista} modo={jogo.modo} concluida={concluida} />}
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
        </>
    );
}

/** "1 mensagem não lida", "3 mensagens não lidas". */
export function textoDeNaoLidas(n: number): string {
    return n === 1 ? '1 mensagem não lida' : `${n} mensagens não lidas`;
}

/**
 * Volta à mesa da época. É o botão secundário da própria época (o mesmo de "Abrir o manual", "Manual do banco" e
 * "Guia"), com a contagem de não lidas no selo da ação. O leitor de tela ouve "Abrir a conversa, 2 mensagens não lidas".
 */
export function BotaoDaConversa({ naoLidas, onAbrir }: { naoLidas: number; onAbrir(): void }) {
    return (
        <button type="button" className="botao-era vazado pedido-conversa" onClick={onAbrir} aria-haspopup="dialog">
            Abrir a conversa
            {naoLidas > 0 && (
                <>
                    <b aria-hidden="true">{naoLidas}</b>
                    <span className="visualmente-oculto">, {textoDeNaoLidas(naoLidas)}</span>
                </>
            )}
        </button>
    );
}

/** Enunciado, o modo da tarefa (selo e seletor), o desafio extra do Difícil e a história, que fica recolhida. */
export function Enunciado({ tarefa, jogo }: { tarefa: TarefaDoJogo; jogo?: Jogo }) {
    const mesa = useMesaDaFase();
    const pedido = mesa?.pedido ?? null;
    const de = pedido && 'papel' in pedido.de ? pedido.de : null;

    return (
        <div className="enunciado">
            {jogo && <BarraDoModo jogo={jogo} />}
            {pedido ? (
                <div className="pedido">
                    <p className="pedido-de">
                        <span className="pedido-ponto" style={{ background: de?.cor }} aria-hidden="true" />
                        Pedido de {de?.nome ?? 'você'}
                    </p>
                    <p className="enunciado-texto">{pedido.pedido}</p>
                    {mesa?.pedidoDaDemanda && (
                        <details className="pedido-demanda">
                            <summary>A demanda inteira</summary>
                            <p>{mesa.pedidoDaDemanda}</p>
                        </details>
                    )}
                    <BotaoDaConversa naoLidas={mesa?.naoLidas ?? 0} onAbrir={() => mesa?.abrirMesa()} />
                </div>
            ) : (
                <p className="enunciado-texto">{tarefa.enunciado || tarefa.desc}</p>
            )}
            {jogo?.dificuldade?.desafio_extra && (
                <p className="desafio-extra">
                    <strong>Desafio extra (Difícil):</strong> {jogo.dificuldade.desafio_extra}
                </p>
            )}
            {tarefa.historia && (
                <details className="historia">
                    <summary>A história</summary>
                    <p>{tarefa.historia}</p>
                </details>
            )}
        </div>
    );
}

/** O aviso do envio (corrigindo, erro, limite, indisponível): fica no alto da área que rola, à vista. */
/** C, PHP e JavaScript são corrigidos no navegador (docs/v2-navegador.md): valem como progresso, nunca como ranking. */
export function rodaNoNavegador(jogo: Jogo): boolean {
    return /^(c|php|js)-/.test(jogo.tarefa.id);
}

export function Aviso({ jogo, logado }: { jogo: Jogo; logado: boolean }) {
    return (
        <>
            {rodaNoNavegador(jogo) && (
                <p className="aviso aviso-info aviso-navegador" role="note">
                    <strong>Esta fase é corrigida no seu navegador.</strong> Os testes vêm junto com a página, então o servidor não tem como confirmar o resultado: ele conta para o seu progresso e rende pontos, mas fica fora do ranking.
                </p>
            )}
            <div className="aviso-topo">
                <AvisoDeEnvio envio={jogo.envio} espera={jogo.espera} semJogador={!logado} />
            </div>
        </>
    );
}
