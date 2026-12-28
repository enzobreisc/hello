import { EditorDeCodigo } from '../editor';
import type { PropsDoLayout } from './Comum';
import CascaDaFase from './casca/CascaDaFase';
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

/** Aba "Página": o navegador onde o código roda, com a página de testes. */
function Navegador({ jogo }: { jogo: Jogo }) {
    return (
        <div className="js-navegador">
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
        </div>
    );
}

/** Aba "Console": o que o código imprimiu, o erro que o impediu de rodar e o desafio do Difícil. */
function Console({ jogo }: { jogo: Jogo }) {
    const local = jogo.local;
    const dificil = jogo.modo === 'dificil';
    const vazio = !local || (local.saida.length === 0 && !local.erroDeCodigo && local.desafio.length === 0 && !local.interrompido);
    return (
        <div className="js-console-corpo" role="log" aria-label="Console" aria-live="polite">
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
                    <p className="js-subtitulo">Desafio extra</p>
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

/** Fase 5 (2015): editor escuro; o navegador (Página) e o console do Worker são abas do console. */
export default function LayoutJs(props: PropsDoLayout) {
    const { jogo, config } = props;
    const { tarefa } = jogo;

    return (
        <CascaDaFase
            {...props}
            classeDaFase="fase-js"
            cabecalhoDoManual="Documentação"
            editor={
                <>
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
                    <p className="js-status" aria-hidden="true">
                        <span>UTF-8</span>
                        <span>Espaços: 2</span>
                        <span>JavaScript</span>
                    </p>
                </>
            }
            abasDoConsole={[
                { id: 'pagina', rotulo: 'Página', conteudo: <Navegador jogo={jogo} /> },
                { id: 'console', rotulo: 'Console', conteudo: <Console jogo={jogo} /> },
            ]}
        />
    );
}
