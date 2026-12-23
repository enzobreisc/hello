import { Link } from '@inertiajs/react';

import { EditorDeCodigo } from '../editor';
import simbolo from '../../../design/svg/hello-simbolo.svg';
import type { ExecucaoDoAgente as Execucao } from '../tipos';
import { Acoes, Acompanhamento, Aviso, Enunciado, marcaDaTarefa, nomeDaTarefa } from './Comum';
import type { PropsDoLayout } from './Comum';
import DocDeAjuda from './DocDeAjuda';
import ExecucaoDoAgente, { ehExecucao } from './ExecucaoDoAgente';
import PainelDaPartida from './PainelDaPartida';

/** Fase 6 (2026): a frota de agentes, o terminal, o editor com as mudanças e a execução do agente. */
export default function LayoutIa({ fase, jogo, config, proxima, logado }: PropsDoLayout) {
    const { tarefa } = jogo;
    const tela = tarefa.tela;
    const exemplo = jogo.resposta?.exemplo;
    const execucao: Execucao | null = jogo.enviando && jogo.passosAoVivo.length > 0 ? { passos: jogo.passosAoVivo } : ehExecucao(exemplo) ? exemplo : null;
    const acao = tela?.acao ?? config.rotuloExecutar;

    return (
        <div className="fase fase-ia" data-epoca={config.epoca}>
            <header className="ia-topo">
                <img src={simbolo} alt="" width={24} height={24} />
                <strong>hello.md · frota de agentes</strong>
                {tela?.hora && (
                    <span className="suave ia-relogio">
                        Sexta, {tela.hora} · cliente apresenta às 18:00 · {tela.tok ?? '0'} de 10.000 tokens
                    </span>
                )}
            </header>

            <nav className="ia-tarefas" aria-label="Tarefas">
                <ol className="tarefas">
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
            </nav>

            <div className="ia-corpo">
                <aside className="ia-agentes" aria-label="Agentes">
                    <ul>
                        {(tela?.ags ?? []).map((a) => (
                            <li key={a.n}>
                                <span className="agente-nome">
                                    <span className="agente-bolinha" style={{ background: a.c }} aria-hidden="true" /> {a.n}
                                </span>
                                <code className="agente-branch">{a.b}</code>
                                <span className="agente-estado" style={{ color: a.c }}>
                                    {a.s}
                                </span>
                            </li>
                        ))}
                    </ul>
                </aside>

                <section className="ia-terminal" aria-label="Terminal">
                    <h2 className="painel-titulo">Terminal</h2>
                    <div className="painel-corpo rolagem">
                        {tela?.mid && <pre className="terminal-texto">{tela.mid}</pre>}
                        {(execucao !== null || jogo.enviando) && <ExecucaoDoAgente execucao={execucao ?? { passos: [] }} aoVivo={jogo.enviando} />}
                        <PainelDaPartida logado={logado} />
                    </div>
                </section>

                <section className="ia-alteracoes" aria-label="Alterações">
                    <h2 className="painel-titulo">{tela?.tit ?? 'Alterações'}</h2>
                    <div className="ia-editor">
                        <EditorDeCodigo
                            chave={tarefa.id}
                            valor={jogo.codigo}
                            onChange={jogo.setCodigo}
                            hl={tarefa.hl}
                            linguagem={config.linguagem}
                            rotulo={`Texto editável de ${tarefa.nome}`}
                            aoExecutar={() => void jogo.executar()}
                        />
                    </div>
                    <div className="ia-rodape">
                        <div className="rolagem ia-rodape-texto">
                            <Aviso jogo={jogo} logado={logado} />
                    <Enunciado tarefa={tarefa} jogo={jogo} />
                            <Acompanhamento jogo={jogo} logado={logado} />
                        </div>
                        <Acoes jogo={jogo} config={{ ...config, rotuloExecutar: acao }} proxima={proxima} logado={logado} classe="botao-era">
                            <button type="button" className="botao-era vazado" onClick={() => jogo.setDocAberto(true)} aria-haspopup="dialog">
                                {config.rotuloDoc}
                            </button>
                            <button type="button" className="botao-era vazado" onClick={jogo.voltarAoInicial} disabled={jogo.codigo === tarefa.code}>
                                Texto inicial
                            </button>
                            <Link href="/" className="botao-era vazado empurra">
                                {config.rotuloInicio}
                            </Link>
                        </Acoes>
                    </div>
                </section>
            </div>

            {jogo.docAberto && <DocDeAjuda titulo={tarefa.dt} texto={tarefa.db} exemplo={tarefa.de} cabecalho="guia.md" rotuloFechar={config.rotuloFecharDoc} onFechar={() => jogo.setDocAberto(false)} />}
        </div>
    );
}
