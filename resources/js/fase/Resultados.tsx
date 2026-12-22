import { useEffect, useRef } from 'react';

import type { ErroDidatico, RespostaDaTentativa, TarefaDoJogo } from '../tipos';

/** Divide os resultados (um por teste, na ordem das etapas) pelas etapas da tarefa. */
export function agruparPorEtapa(tarefa: TarefaDoJogo, resposta: RespostaDaTentativa) {
    let i = 0;
    return tarefa.etapas.map((e) => {
        const itens = resposta.resultados.slice(i, i + e.testes.length);
        i += e.testes.length;
        return { etapa: e, itens };
    });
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
export default function Resultados({ tarefa, resposta }: { tarefa: TarefaDoJogo; resposta: RespostaDaTentativa }) {
    const passaram = resposta.resultados.filter((r) => r.passou).length;
    const total = resposta.resultados.length;
    const grupos = agruparPorEtapa(tarefa, resposta);
    const raiz = useRef<HTMLElement>(null);
    // Resposta nova: traz o resultado para dentro da área que rola.
    useEffect(() => {
        raiz.current?.scrollIntoView?.({ block: 'nearest' });
    }, [resposta]);

    return (
        <section ref={raiz} className="resultados" aria-label="Resultado dos testes">
            <p className={`resultados-resumo ${resposta.concluida ? 'ok' : 'falha'}`} role="status">
                {resposta.concluida
                    ? `Todos os ${total} testes passaram. Tarefa concluída.`
                    : `${passaram} de ${total} testes passaram.`}
                {resposta.duracao_ms !== null && <span className="suave"> ({resposta.duracao_ms} ms)</span>}
            </p>
            {!resposta.concluida && resposta.didatico_geral && <ErroExplicado erro={resposta.didatico_geral} />}
            {grupos.map(({ etapa, itens }) => (
                <div key={etapa.n} className="resultados-etapa">
                    <h4>
                        Etapa {etapa.n}: {etapa.titulo}
                    </h4>
                    {itens.length === 0 ? (
                        <p className="suave">Sem resultado ainda.</p>
                    ) : (
                        <ul>
                            {itens.map((r, k) => (
                                <li key={`${etapa.n}-${k}`} className={r.passou ? 'passou' : 'falhou'}>
                                    <span className="teste-marca" aria-hidden="true">
                                        {r.passou ? '✓' : '✗'}
                                    </span>
                                    <span>
                                        <span className="teste-nome">{r.nome}</span>
                                        <span className="visualmente-oculto">{r.passou ? ': passou' : ': não passou'}</span>
                                        {r.explicacao && <span className="teste-explicacao">{r.explicacao}</span>}
                                        {r.mensagem && <span className="teste-mensagem">{r.mensagem}</span>}
                                        {!r.passou && r.didatico && <ErroExplicado erro={r.didatico} />}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            ))}
        </section>
    );
}
