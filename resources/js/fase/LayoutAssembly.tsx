import { Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';

import { EditorDeCodigo } from '../editor';
import { Acoes, Acompanhamento, Aviso, Enunciado, marcaDaTarefa, nomeDaTarefa, tracoDa } from './Comum';
import type { PropsDoLayout } from './Comum';
import DocDeAjuda from './DocDeAjuda';
import Traco from './Traco';

/** Fase 1 (1985): o micro com monitor CRT à esquerda e o caderno à direita. */
export default function LayoutAssembly({ fase, jogo, config, proxima, logado }: PropsDoLayout) {
    const { tarefa } = jogo;
    const traco = tracoDa(jogo);
    const [aba, setAba] = useState<'codigo' | 'traco'>('codigo');

    // Tarefa nova ou um envio novo: o traço antigo não vale mais.
    useEffect(() => setAba('codigo'), [tarefa.id]);
    useEffect(() => {
        if (traco === null) setAba('codigo');
    }, [traco]);

    return (
        <div className="fase fase-asm" data-epoca={config.epoca}>
            <div className="monitor">
                <div className="crt">
                    <div className="crt-abas">
                        <div className="crt-abas-lista" role="tablist" aria-label="Tela do monitor">
                        <button type="button" role="tab" id="aba-codigo" aria-selected={aba === 'codigo'} aria-controls="painel-codigo" onClick={() => setAba('codigo')}>
                            Código
                        </button>
                        <button
                            type="button"
                            role="tab"
                            id="aba-traco"
                            aria-selected={aba === 'traco'}
                            aria-controls="painel-traco"
                            disabled={traco === null}
                            title={traco === null ? 'Execute o programa para ver o passo a passo' : undefined}
                            onClick={() => setAba('traco')}
                        >
                            Passo a passo
                        </button>
                        </div>
                        {/* Fora da lista de abas: é uma ação, não uma aba. */}
                        {aba === 'codigo' && (
                            <button type="button" className="crt-restaurar" onClick={jogo.voltarAoInicial} disabled={jogo.codigo === tarefa.code}>
                                Código inicial
                            </button>
                        )}
                    </div>
                    <div id="painel-codigo" role="tabpanel" aria-labelledby="aba-codigo" hidden={aba !== 'codigo'} className="crt-corpo">
                        <EditorDeCodigo
                            chave={tarefa.id}
                            valor={jogo.codigo}
                            onChange={jogo.setCodigo}
                            hl={tarefa.hl}
                            linguagem={config.linguagem}
                            numeros={config.numeros}
                            rotulo={`Código Assembly de ${tarefa.nome}`}
                            aoExecutar={() => void jogo.executar()}
                        />
                        <p className="crt-dica suave">Ctrl+Enter monta e executa. Esc e depois Tab saem do editor.</p>
                    </div>
                    <div id="painel-traco" role="tabpanel" aria-labelledby="aba-traco" hidden={aba !== 'traco'} className="crt-corpo">
                        {traco !== null && aba === 'traco' && <Traco traco={traco} />}
                    </div>
                </div>
            </div>

            <aside className="caderno" aria-label="Caderno">
                <div className="caderno-topo">
                    <h1>{config.rotuloLista}</h1>
                    <span aria-label={`${jogo.concluidas} de ${jogo.totalDeTarefas} tarefas concluídas`}>
                        {jogo.concluidas}/{jogo.totalDeTarefas}
                    </span>
                </div>
                <ol className="tarefas" aria-label="Tarefas">
                    {fase.tarefas.map((t, i) => (
                        <li key={t.id}>
                            <button type="button" className="tarefa" aria-current={i === jogo.indice ? 'true' : undefined} onClick={() => jogo.irPara(i)}>
                                <span className="tarefa-marca" aria-hidden="true">
                                    {marcaDaTarefa(jogo, t, i)}
                                </span>
                                <span>{nomeDaTarefa(t)}</span>
                            </button>
                        </li>
                    ))}
                </ol>
                <div className="caderno-meio">
                    <Aviso jogo={jogo} logado={logado} />
                    <Enunciado tarefa={tarefa} jogo={jogo} />
                    <Acompanhamento jogo={jogo} logado={logado} />
                </div>
                <Acoes jogo={jogo} config={config} proxima={proxima} logado={logado} classe="botao-era">
                    <button type="button" className="botao-era vazado" onClick={() => jogo.setDocAberto(true)} aria-haspopup="dialog">
                        {config.rotuloDoc}
                    </button>
                    <Link href="/" className="link-inicio">
                        {config.rotuloInicio}
                    </Link>
                </Acoes>
            </aside>

            {jogo.docAberto && (
                <DocDeAjuda titulo={tarefa.dt} texto={tarefa.db} exemplo={tarefa.de} cabecalho="MANUAL DO MONTADOR 1985" rotuloFechar={config.rotuloFecharDoc} onFechar={() => jogo.setDocAberto(false)} />
            )}
        </div>
    );
}
