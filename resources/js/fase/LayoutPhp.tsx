import { Link } from '@inertiajs/react';

import { EditorDeCodigo } from '../editor';
import { Acoes, Acompanhamento, Aviso, Enunciado, marcaDaTarefa, nomeDaTarefa } from './Comum';
import type { PropsDoLayout } from './Comum';
import DocDeAjuda from './DocDeAjuda';
import type { Jogo } from './useJogo';

function Janela({ titulo, classe = '', children, menu }: { titulo: string; classe?: string; children: React.ReactNode; menu?: string[] }) {
    return (
        <section className={`p-janela ${classe}`} aria-label={titulo}>
            <h2 className="p-titulo">{titulo}</h2>
            {menu && (
                <div className="p-menu" aria-hidden="true">
                    {menu.map((m) => (
                        <span key={m}>{m}</span>
                    ))}
                </div>
            )}
            {children}
        </section>
    );
}

/**
 * A página que o código do jogador montou, no navegador de mentira. O HTML vem de código hostil: entra só numa
 * moldura isolada (`sandbox` vazio: sem script, sem formulário, sem acesso à página do jogo).
 */
function PaginaDoNavegador({ jogo }: { jogo: Jogo }) {
    const l = jogo.local;
    if (!l) return <p className="p-pagina-vazia">Aperte “Enviar por FTP e atualizar” para ver a sua página.</p>;
    const html = l.saida.join('\n');
    return <iframe title="A sua página, como o visitante vê" className="p-moldura" sandbox="" referrerPolicy="no-referrer" srcDoc={`<!doctype html><meta charset="utf-8"><style>body{font:19px "Times New Roman",Times,serif;margin:20px 24px;color:#101218}h1{font-size:34px}</style>${html}`} />;
}

/** O aviso do navegador sobre o resultado, com a cor do protótipo (vermelho e verde, texto branco). */
function Faixa({ jogo }: { jogo: Jogo }) {
    const l = jogo.local;
    if (!l) return null;
    const ok = l.resultados.filter((r) => r.passou).length;
    const tudo = ok === l.resultados.length && l.resultados.length > 0;
    const motivo = l.erroDeCodigo ?? (l.interrompido ? 'o script passou do limite de tempo' : null);
    return (
        <p className={`p-faixa ${tudo ? 'ok' : 'erro'}`} role="status">
            {motivo ? `O script não rodou: ${motivo.replace(/[.\s]+$/, '')}.` : `Testes: ${ok} de ${l.resultados.length} OK.`}
        </p>
    );
}

/** Fase 3 (2000): janelas com bisel sobre o fundo verde-azulado e um navegador de mentira. */
export default function LayoutPhp({ fase, jogo, config, proxima, logado }: PropsDoLayout) {
    const { tarefa } = jogo;
    return (
        <div className="fase fase-php" data-epoca={config.epoca}>
            <div className="p-grade">
                <div className="p-esquerda">
                    <Janela titulo={`${config.arquivo}: bloco de texto`} classe="p-editor" menu={['Arquivo', 'Editar', 'Pesquisar', 'Ajuda']}>
                        <div className="p-campo">
                            <EditorDeCodigo
                                chave={tarefa.id}
                                valor={jogo.codigo}
                                onChange={jogo.setCodigo}
                                hl={tarefa.hl}
                                linguagem={config.linguagem}
                                numeros={config.numeros}
                                rotulo={`Código PHP de ${tarefa.nome}`}
                                aoExecutar={() => void jogo.executar()}
                            />
                        </div>
                    </Janela>
                    <Janela titulo={`Tarefa ${jogo.indice + 1} de ${jogo.totalDeTarefas}`} classe="p-tarefa">
                        <div className="p-corpo rolagem">
                            <Aviso jogo={jogo} logado={logado} />
                            <Enunciado tarefa={tarefa} jogo={jogo} />
                            <Acompanhamento jogo={jogo} logado={logado} />
                        </div>
                    </Janela>
                    <Janela titulo="Lista de tarefas" classe="p-lista">
                        <ol className="tarefas p-corpo">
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
                    </Janela>
                </div>

                <Janela titulo="hello: navegador" classe="p-navegador" menu={['Voltar', 'Avançar', 'Página inicial', 'Recarregar', 'Parar']}>
                    <div className="p-endereco">
                        <span>Local:</span>
                        <span className="p-url">http://localhost/{config.arquivo}</span>
                    </div>
                    <div className="p-pagina">
                        <PaginaDoNavegador jogo={jogo} />
                        <Faixa jogo={jogo} />
                    </div>
                    <p className="p-status">
                        Tarefas prontas: {jogo.concluidas} de {jogo.totalDeTarefas}
                    </p>
                </Janela>
            </div>

            <footer className="p-barra">
                <Link href="/" className="botao-era">
                    {config.rotuloInicio}
                </Link>
                <button type="button" className="botao-era" onClick={() => jogo.setDocAberto(true)} aria-haspopup="dialog">
                    {config.rotuloDoc}
                </button>
                <button type="button" className="botao-era" onClick={jogo.voltarAoInicial} disabled={jogo.codigo === tarefa.code}>
                    Código inicial
                </button>
                <Acoes jogo={jogo} config={config} proxima={proxima} logado={logado} classe="botao-era" />
            </footer>

            {jogo.docAberto && <DocDeAjuda titulo={tarefa.dt} texto={tarefa.db} exemplo={tarefa.de} cabecalho="Guia de PHP: navegador" rotuloFechar={config.rotuloFecharDoc} onFechar={() => jogo.setDocAberto(false)} />}
        </div>
    );
}
