import { Link } from '@inertiajs/react';

import simbolo from '../../../design/svg/hello-simbolo.svg';
import { EditorDeCodigo } from '../editor';
import { Acoes, Acompanhamento, Aviso, Enunciado, marcaDaTarefa, nomeDaTarefa } from './Comum';
import type { PropsDoLayout } from './Comum';
import DocDeAjuda from './DocDeAjuda';
import type { Jogo } from './useJogo';

/** A "página" do navegador: uma bolinha por teste, na ordem, e o resumo da última execução. */
function PaginaDeTestes({ jogo }: { jogo: Jogo }) {
    const r = jogo.resposta;
    const total = jogo.tarefa.etapas.reduce((n, e) => n + e.testes.length, 0);
    if (!r) {
        return (
            <div className="js-pagina-vazia">
                <p className="js-pagina-titulo">hello.js</p>
                <p className="suave">Aperte Rodar para ver os {total} testes desta tarefa passarem (ou não).</p>
            </div>
        );
    }
    const passaram = r.resultados.filter((x) => x.passou).length;
    return (
        <div className="js-pagina-cheia">
            <p className="js-pagina-titulo">{r.concluida ? 'Tudo verde.' : `${passaram} de ${r.resultados.length} testes`}</p>
            <ol className="js-bolinhas" aria-label="Testes, na ordem">
                {r.resultados.map((x, i) => (
                    <li key={i} className={x.passou ? 'passou' : 'falhou'}>
                        <span className="visualmente-oculto">
                            Teste {i + 1}: {x.passou ? 'passou' : 'não passou'}
                        </span>
                    </li>
                ))}
            </ol>
            {jogo.local?.duracaoMs !== undefined && <p className="suave js-pagina-tempo">rodou em {Math.max(1, Math.round(jogo.local.duracaoMs))} ms, sem sair do navegador</p>}
        </div>
    );
}

/** O console do Worker: o que o código imprimiu, o erro que o impediu de rodar e o desafio do Difícil. */
function Console({ jogo }: { jogo: Jogo }) {
    const local = jogo.local;
    const dificil = jogo.modo === 'dificil';
    const vazio = !local || (local.saida.length === 0 && !local.erroDeCodigo && local.desafio.length === 0 && !local.interrompido);
    return (
        <div className="js-console-corpo rolagem" role="log" aria-label="Console" aria-live="polite">
            {vazio && <p className="js-console-vazio">{local ? 'Nada foi impresso.' : '> aguardando você rodar…'}</p>}
            {local?.saida.map((linha, i) => (
                <p key={i} className="js-linha">
                    <span aria-hidden="true">&gt; </span>
                    {linha}
                </p>
            ))}
            {local?.erroDeCodigo && <p className="js-linha js-erro">{dificil ? 'O código não rodou.' : local.erroDeCodigo}</p>}
            {local?.interrompido && !local.erroDeCodigo && <p className="js-linha js-erro">O executor parou o código: passou do limite de tempo.</p>}
            {local && local.desafio.length > 0 && (
                <div className="js-desafio">
                    <p className="js-console-titulo">Desafio extra</p>
                    <ul>
                        {local.desafio.map((d) => (
                            <li key={d.chave} className={d.passou ? 'passou' : 'falhou'}>
                                <span aria-hidden="true">{d.passou ? '✓' : '✗'}</span>
                                <span>
                                    {d.descricao}
                                    <span className="visualmente-oculto">{d.passou ? ': cumprido' : ': não cumprido'}</span>
                                    {!d.passou && d.mensagem && <span className="js-desafio-msg">{d.mensagem}</span>}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

/** Fase 5 (2015): editor escuro, lateral de tarefas, o navegador com a página e o console do Worker. */
export default function LayoutJs({ fase, jogo, config, proxima, logado }: PropsDoLayout) {
    const { tarefa } = jogo;

    return (
        <div className="fase fase-js" data-epoca={config.epoca}>
            <aside className="js-lateral" aria-label="Tarefas e enunciado">
                <div className="js-marca">
                    <img src={simbolo} alt="" width={24} height={24} />
                    <strong>hello</strong>
                </div>
                <h2 className="js-lateral-titulo">
                    {config.rotuloLista} · {jogo.concluidas} de {jogo.totalDeTarefas}
                </h2>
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
                <div className="js-enunciado rolagem">
                    <Aviso jogo={jogo} logado={logado} />
                    <Enunciado tarefa={tarefa} jogo={jogo} />
                </div>
            </aside>

            <main className="js-centro">
                <div className="js-aba" role="presentation">
                    <span className="js-aba-nome">{config.arquivo}</span>
                </div>
                <section className="js-editor" aria-label="Editor">
                    <EditorDeCodigo
                        chave={tarefa.id}
                        valor={jogo.codigo}
                        onChange={jogo.setCodigo}
                        hl={tarefa.hl}
                        linguagem={config.linguagem}
                        numeros={config.numeros}
                        rotulo={`Código de ${tarefa.nome}`}
                        aoExecutar={() => void jogo.executar()}
                    />
                </section>
                <p className="js-status" aria-hidden="true">
                    <span>UTF-8</span>
                    <span>Espaços: 2</span>
                    <span>JavaScript</span>
                </p>
                <section className="js-testes rolagem" aria-label="Etapas e testes">
                    <Acompanhamento jogo={jogo} logado={logado} />
                </section>
            </main>

            <aside className="js-direita" aria-label="Navegador e console">
                <section className="js-navegador" aria-label="Navegador">
                    <div className="js-endereco">
                        <span aria-hidden="true" className="js-pontos">
                            <i />
                            <i />
                            <i />
                        </span>
                        <span className="js-url">localhost:3000</span>
                    </div>
                    <div className="js-pagina">
                        <PaginaDeTestes jogo={jogo} />
                    </div>
                </section>
                <section className="js-console" aria-label="Console">
                    <h2 className="js-console-titulo">Console</h2>
                    <Console jogo={jogo} />
                </section>
            </aside>

            <footer className="js-barra">
                <Link href="/" className="botao-era vazado">
                    {config.rotuloInicio}
                </Link>
                <button type="button" className="botao-era vazado" onClick={() => jogo.setDocAberto(true)} aria-haspopup="dialog">
                    {config.rotuloDoc}
                </button>
                <button type="button" className="botao-era vazado" onClick={jogo.voltarAoInicial} disabled={jogo.codigo === tarefa.code}>
                    Código inicial
                </button>
                <Acoes jogo={jogo} config={config} proxima={proxima} logado={logado} classe="botao-era" />
            </footer>

            {jogo.docAberto && <DocDeAjuda titulo={tarefa.dt} texto={tarefa.db} exemplo={tarefa.de} cabecalho="Documentação" rotuloFechar={config.rotuloFecharDoc} onFechar={() => jogo.setDocAberto(false)} />}
        </div>
    );
}
