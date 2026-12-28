import type { ErroDidatico, RespostaDaTentativa, ResultadoDeTeste, TarefaDoJogo } from '../tipos';

/** O que a API já devolve sobre as etapas depois da atual: só o número e quantos testes têm. */
type RespostaComBloqueio = RespostaDaTentativa & { etapas_bloqueadas?: { n: number; testes: number }[] };

/** A mensagem do montador (Assembly) é uma só para o programa inteiro, mas o corretor a repete em cada teste. */
const MONTAGEM = /^O programa não foi montado/i;

function montagemDe(resposta: RespostaDaTentativa): string | null {
    return resposta.resultados.find((r) => !r.passou && r.mensagem && MONTAGEM.test(r.mensagem))?.mensagem ?? null;
}

/** Divide os resultados (um por teste, na ordem das etapas) pelas etapas da tarefa. */
export function agruparPorEtapa(tarefa: TarefaDoJogo, resposta: RespostaDaTentativa) {
    let i = 0;
    return tarefa.etapas.map((e) => {
        const itens = resposta.resultados.slice(i, i + e.testes.length);
        i += e.testes.length;
        return { etapa: e, itens };
    });
}

/** A etapa que este envio abriu (o jogador acabou de vencer a anterior): os testes dela ainda não foram tentados. */
function recemLiberada(n: number, etapaEnviada: number | null | undefined, resposta: RespostaDaTentativa): boolean {
    return etapaEnviada != null && !resposta.concluida && n > etapaEnviada;
}

/** Os testes que contam neste envio: os da etapa em que o jogador estava e das anteriores. */
export function contarResultados(tarefa: TarefaDoJogo, resposta: RespostaDaTentativa, etapaEnviada?: number | null): { passaram: number; total: number } {
    const liberadas = new Set<ResultadoDeTeste>(agruparPorEtapa(tarefa, resposta).filter((g) => recemLiberada(g.etapa.n, etapaEnviada, resposta)).flatMap((g) => g.itens));
    const vistos = resposta.resultados.filter((t) => !liberadas.has(t));
    return { passaram: vistos.filter((t) => t.passou).length, total: vistos.length };
}

/** O erro explicado em três frases curtas: o que se vê, por que acontece e como arrumar. */
export function ErroExplicado({ erro }: { erro: ErroDidatico }) {
    return (
        <dl className="erro-didatico">
            <div>
                <dt>O que você vê</dt>
                <dd>{erro.sintoma}</dd>
            </div>
            <div>
                <dt>Por que acontece</dt>
                <dd>{erro.causa}</dd>
            </div>
            <div>
                <dt>Como arrumar</dt>
                <dd>{erro.como_corrigir}</dd>
            </div>
        </dl>
    );
}

/** Resultado por teste: nome, se passou e a mensagem curta. Nunca entrada nem saída esperada. */
export default function Resultados({ tarefa, resposta, etapaEnviada = null }: { tarefa: TarefaDoJogo; resposta: RespostaDaTentativa; etapaEnviada?: number | null }) {
    const { passaram, total } = contarResultados(tarefa, resposta, etapaEnviada);
    const grupos = agruparPorEtapa(tarefa, resposta);
    const bloqueadas = new Map(((resposta as RespostaComBloqueio).etapas_bloqueadas ?? []).map((b) => [b.n, b.testes]));
    const montagem = montagemDe(resposta);
    const avancou = etapaEnviada !== null && resposta.etapas_concluidas >= etapaEnviada && !resposta.concluida;
    const etapaVencida = avancou && passaram === total;

    return (
        <section className="resultados" aria-label="Resultado dos testes">
            <p className={`resultados-resumo ${resposta.concluida || etapaVencida ? 'ok' : 'falha'}`} role="status">
                {resposta.concluida
                    ? `Todos os ${total} testes passaram. Tarefa concluída.`
                    : etapaVencida
                      ? `Etapa ${etapaEnviada} concluída: ${total} de ${total} testes passaram.`
                      : `${passaram} de ${total} testes passaram.`}
                {resposta.duracao_ms !== null && <span className="suave"> ({resposta.duracao_ms} ms)</span>}
            </p>
            {montagem && (
                <p className="resultados-montagem" role="alert">
                    {montagem}
                </p>
            )}
            {!resposta.concluida && resposta.didatico_geral && <ErroExplicado erro={resposta.didatico_geral} />}
            {grupos.map(({ etapa, itens }) => {
                const nova = recemLiberada(etapa.n, etapaEnviada, resposta) && itens.length > 0;
                const travada = !nova && itens.length === 0 && bloqueadas.has(etapa.n);
                return (
                    <div key={etapa.n} className={`resultados-etapa${nova ? ' liberada' : ''}${travada ? ' bloqueada' : ''}`}>
                        <h4>
                            Etapa {etapa.n}: {etapa.titulo}
                        </h4>
                        {nova ? (
                            <p className="suave">Etapa liberada. Execute de novo para testá-la.</p>
                        ) : travada ? (
                            <p className="suave">Bloqueada: vença a etapa anterior para ver os {bloqueadas.get(etapa.n)} testes desta.</p>
                        ) : itens.length === 0 ? (
                            <p className="suave">Sem resultado ainda.</p>
                        ) : (
                            <ul>
                                {itens.map((r, k) => {
                                    const daMontagem = !r.passou && r.mensagem !== null && MONTAGEM.test(r.mensagem);
                                    return (
                                        <li key={`${etapa.n}-${k}`} className={r.passou ? 'passou' : 'falhou'}>
                                            <span className="teste-marca" aria-hidden="true">
                                                {r.passou ? '✓' : '✗'}
                                            </span>
                                            <span>
                                                <span className="teste-nome">{r.nome}</span>
                                                <span className="visualmente-oculto">{r.passou ? ': passou' : ': não passou'}</span>
                                                {r.explicacao && <span className="teste-explicacao">{r.explicacao}</span>}
                                                {r.mensagem && !daMontagem && <span className="teste-mensagem">{r.mensagem}</span>}
                                                {!r.passou && r.didatico && !daMontagem && <ErroExplicado erro={r.didatico} />}
                                            </span>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                );
            })}
        </section>
    );
}
