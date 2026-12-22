import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

import type { FaseDoJogo, TarefaDoJogo } from '../tipos';
import type { ConfigDaEpoca } from './epocas';
import type { Jogo } from './useJogo';
import { ehTraco } from './reprodutor';
import type { Traco } from './reprodutor';
import Etapas from './Etapas';
import Pistas from './Pistas';
import Resultados from './Resultados';
import AvisoDeEnvio from './AvisoDeEnvio';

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
                disabled={!logado || jogo.enviando || jogo.espera > 0}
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
            {feita && ultima && faseFeita && (
                <Link href={proxima} className={`${classe} acao-proxima`}>
                    {config.rotuloFechar}
                </Link>
            )}
            {children}
        </div>
    );
}

/** Tudo o que fica abaixo do enunciado: avisos, etapas, resultado dos testes e pistas. */
export function Acompanhamento({ jogo, logado, mostrarEtapas = true }: { jogo: Jogo; logado: boolean; mostrarEtapas?: boolean }) {
    const { tarefa } = jogo;
    const progresso = jogo.progressoDe(tarefa.id);
    return (
        <>
            {mostrarEtapas && (
                <Etapas tarefa={tarefa} indice={jogo.indice} total={jogo.totalDeTarefas} concluidas={progresso.etapas} tarefaConcluida={progresso.concluida} />
            )}
            {jogo.resposta && <Resultados tarefa={tarefa} resposta={jogo.resposta} />}
            {logado && <Pistas dicas={jogo.dicas} erro={jogo.pistaErro} onLiberar={jogo.liberarPista} />}
        </>
    );
}

/** Enunciado e a história, que fica recolhida para não empurrar o resto da tela. */
export function Enunciado({ tarefa }: { tarefa: TarefaDoJogo }) {
    return (
        <div className="enunciado">
            <p className="enunciado-texto">{tarefa.enunciado || tarefa.desc}</p>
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
export function Aviso({ jogo, logado }: { jogo: Jogo; logado: boolean }) {
    return (
        <div className="aviso-topo">
            <AvisoDeEnvio envio={jogo.envio} espera={jogo.espera} semJogador={!logado} />
        </div>
    );
}
