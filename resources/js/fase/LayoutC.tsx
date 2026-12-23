import { Link } from '@inertiajs/react';

import { EditorDeCodigo } from '../editor';
import { Acoes, Acompanhamento, Aviso, Enunciado, marcaDaTarefa, nomeDaTarefa } from './Comum';
import type { PropsDoLayout } from './Comum';
import DocDeAjuda from './DocDeAjuda';
import type { Jogo } from './useJogo';

const MENU = ['Arquivo', 'Editar', 'Executar', 'Compilar', 'Projeto', 'Opções', 'Depurar'];

/** Um painel de borda dupla com o rótulo sobre a borda, como na tela do compilador. */
function Painel({ rotulo, classe = '', children, ...resto }: { rotulo: string; classe?: string; children: React.ReactNode } & React.HTMLAttributes<HTMLElement>) {
    return (
        <section className={`c-painel ${classe}`} aria-label={rotulo} {...resto}>
            <h2 className="c-rotulo" aria-hidden="true">
                {rotulo}
            </h2>
            {children}
        </section>
    );
}

/** O mapa de testes: uma célula por teste, como as células da memória do protótipo. Nada aqui é inventado: vem da última execução. */
function MapaDeTestes({ jogo }: { jogo: Jogo }) {
    const testes = jogo.tarefa.etapas.flatMap((e) => e.testes);
    const feitos = new Map((jogo.local?.resultados ?? []).map((r) => [r.id, r.passou]));
    return (
        <ul className="c-celulas" aria-label="Testes, na ordem">
            {testes.map((t) => {
                const v = feitos.get(t.id);
                const estado = v === undefined ? 'vazio' : v ? 'passou' : 'falhou';
                const [, e, n] = /-e(\d+)-t(\d+)$/.exec(t.id) ?? [];
                return (
                    <li key={t.id} className={`c-celula ${estado}`}>
                        <span className="c-celula-valor" aria-hidden="true">
                            {v === undefined ? '--' : v ? 'OK' : 'ERRO'}
                        </span>
                        <span className="c-celula-nome">
                            e{e}.t{n}
                            <span className="visualmente-oculto">: {v === undefined ? 'ainda não rodou' : v ? 'passou' : 'não passou'}</span>
                        </span>
                    </li>
                );
            })}
        </ul>
    );
}

/** A janela de mensagens: compilação, o que o programa imprimiu e o desafio do Difícil. */
function Saida({ jogo }: { jogo: Jogo }) {
    const l = jogo.local;
    if (!l) return <p className="c-saida-linha">Pronto para compilar.</p>;
    const falhas = l.resultados.filter((r) => !r.passou).length;
    return (
        <div role="log" aria-live="polite" className="c-saida-texto">
            {l.erroDeCodigo ? <p className="c-saida-linha erro">{l.erroDeCodigo}</p> : <p className="c-saida-linha">Compilado sem erros. {l.resultados.length - falhas} de {l.resultados.length} testes OK.</p>}
            {l.interrompido && <p className="c-saida-linha erro">Interrompido: passou do limite de tempo.</p>}
            {l.saida.map((linha, i) => (
                <p key={i} className="c-saida-linha">
                    {linha}
                </p>
            ))}
            {l.desafio.some((d) => !d.passou) && l.desafio.filter((d) => !d.passou).map((d) => (
                <p key={d.chave} className="c-saida-linha erro">
                    Desafio: {d.descricao}
                </p>
            ))}
        </div>
    );
}

/** Fase 2 (1989): o compilador em tela azul, com menu, painéis de borda dupla e barra de teclas. */
export default function LayoutC({ fase, jogo, config, proxima, logado }: PropsDoLayout) {
    const { tarefa } = jogo;
    return (
        <div className="fase fase-c" data-epoca={config.epoca}>
            <header className="c-menu">
                <span className="c-menu-itens" aria-hidden="true">
                    {MENU.map((m) => (
                        <span key={m}>{m}</span>
                    ))}
                </span>
                <Link href="/" className="c-sair">
                    {config.rotuloInicio}
                </Link>
            </header>

            <div className="c-grade">
                <Painel rotulo={config.arquivo.toUpperCase()} classe="c-editor">
                    <EditorDeCodigo
                        chave={tarefa.id}
                        valor={jogo.codigo}
                        onChange={jogo.setCodigo}
                        hl={tarefa.hl}
                        linguagem={config.linguagem}
                        numeros={config.numeros}
                        rotulo={`Código C de ${tarefa.nome}`}
                        aoExecutar={() => void jogo.executar()}
                    />
                </Painel>

                <Painel rotulo={`TESTES ${(jogo.local?.resultados ?? []).filter((r) => r.passou).length}/${tarefa.etapas.reduce((n, e) => n + e.testes.length, 0)}`} classe="c-testes">
                    <MapaDeTestes jogo={jogo} />
                </Painel>

                <div className="c-direita">
                    <Painel rotulo={`${config.rotuloLista.toUpperCase()} ${jogo.concluidas}/${jogo.totalDeTarefas}`} classe="c-lista">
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
                    </Painel>
                    <Painel rotulo={`TAREFA ${jogo.indice + 1}`} classe="c-tarefa">
                        <div className="c-tarefa-corpo rolagem">
                            <Aviso jogo={jogo} logado={logado} />
                            <Enunciado tarefa={tarefa} jogo={jogo} />
                            <Acompanhamento jogo={jogo} logado={logado} />
                        </div>
                    </Painel>
                    <Painel rotulo="SAÍDA" classe="c-saida">
                        <Saida jogo={jogo} />
                    </Painel>
                </div>
            </div>

            <footer className="c-barra">
                <button type="button" className="c-tecla" onClick={() => jogo.setDocAberto(true)} aria-haspopup="dialog">
                    <b>F1</b> Ajuda
                </button>
                <button type="button" className="c-tecla" onClick={jogo.voltarAoInicial} disabled={jogo.codigo === tarefa.code}>
                    Código inicial
                </button>
                <Acoes jogo={jogo} config={config} proxima={proxima} logado={logado} classe="botao-era" />
            </footer>

            {jogo.docAberto && <DocDeAjuda titulo={tarefa.dt} texto={tarefa.db} exemplo={tarefa.de} cabecalho="Ajuda" rotuloFechar={config.rotuloFecharDoc} onFechar={() => jogo.setDocAberto(false)} />}
        </div>
    );
}
