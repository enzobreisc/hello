import { Link } from '@inertiajs/react';

import { EditorDeCodigo } from '../editor';
import type { ExecucaoDeSql, TabelaDeResultado as Tabela } from '../tipos';
import { Acoes, Acompanhamento, Aviso, Enunciado, marcaDaTarefa, nomeDaTarefa } from './Comum';
import type { PropsDoLayout } from './Comum';
import DocDeAjuda from './DocDeAjuda';
import TabelaDeResultado from './TabelaDeResultado';

function ehTabela(v: unknown): v is Tabela {
    return typeof v === 'object' && v !== null && Array.isArray((v as Tabela).cols) && Array.isArray((v as Tabela).lin);
}

/** Fase 4 (2005): o cliente de banco com consulta, resultado, plano do EXPLAIN e mensagens. */
export default function LayoutSql({ fase, jogo, config, proxima, logado }: PropsDoLayout) {
    const { tarefa } = jogo;
    const exemplo = (jogo.resposta?.exemplo ?? null) as ExecucaoDeSql | null;
    // O que o servidor devolver (resultado do jogador ou plano) vence o estado de partida da tarefa.
    const tabela = ehTabela(exemplo?.plano) ? exemplo.plano : ehTabela(exemplo?.res) ? exemplo.res : (tarefa.tela?.res ?? null);
    const mensagem = typeof exemplo?.msg === 'string' ? exemplo.msg : (tarefa.tela?.msg ?? '');

    return (
        <div className="fase fase-sql" data-epoca={config.epoca}>
            <div className="sql-grade">
                <section className="janela sql-consulta" aria-label="Consulta">
                    <div className="janela-titulo sql-titulo">
                        <h2>Consulta: {config.arquivo}</h2>
                        <button type="button" className="sql-restaurar" onClick={jogo.voltarAoInicial} disabled={jogo.codigo === tarefa.code}>
                            Consulta inicial
                        </button>
                    </div>
                    <div className="janela-corpo campo-editor">
                        <EditorDeCodigo
                            chave={tarefa.id}
                            valor={jogo.codigo}
                            onChange={jogo.setCodigo}
                            hl={tarefa.hl}
                            linguagem={config.linguagem}
                            numeros={config.numeros}
                            rotulo={`Consulta SQL de ${tarefa.nome}`}
                            aoExecutar={() => void jogo.executar()}
                        />
                    </div>
                </section>

                <div className="sql-direita">
                <section className="janela sql-chamados" aria-label="Chamados">
                    <h2 className="janela-titulo">
                        {config.rotuloLista} ({jogo.concluidas} de {jogo.totalDeTarefas})
                    </h2>
                    <ol className="tarefas janela-corpo">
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
                </section>

                <section className="janela sql-chamado" aria-label={`Chamado ${jogo.indice + 1}`}>
                    <h2 className="janela-titulo">Chamado {jogo.indice + 1}</h2>
                    <div className="janela-corpo rolagem">
                        <Aviso jogo={jogo} logado={logado} />
                        <Enunciado tarefa={tarefa} jogo={jogo} />
                        <Acompanhamento jogo={jogo} logado={logado} />
                    </div>
                    {/* As ações ficam no pé do chamado, como os botões de uma janela de 2005: nada de barra fixa na tela. */}
                    <div className="sql-rodape">
                        <Acoes jogo={jogo} config={config} proxima={proxima} logado={logado} classe="botao-era">
                            <button type="button" className="botao-era vazado" onClick={() => jogo.setDocAberto(true)} aria-haspopup="dialog">
                                {config.rotuloDoc}
                            </button>
                            <Link href="/" className="link-inicio">
                                {config.rotuloInicio}
                            </Link>
                        </Acoes>
                    </div>
                </section>
                </div>

                <section className="janela sql-resultado" aria-label="Resultado">
                    <h2 className="janela-titulo">Resultado</h2>
                    <div className="janela-corpo">
                        {tabela ? <TabelaDeResultado tabela={tabela} rotulo="Resultado da consulta" /> : <p className="suave">Execute a consulta para ver o resultado.</p>}
                        {mensagem && <p className="sql-tempo">{mensagem}</p>}
                    </div>
                </section>
            </div>

            {jogo.docAberto && (
                <DocDeAjuda titulo={tarefa.dt} texto={tarefa.db} exemplo={tarefa.de} cabecalho="Manual do banco" rotuloFechar={config.rotuloFecharDoc} onFechar={() => jogo.setDocAberto(false)} />
            )}
        </div>
    );
}
