import type { TabelaDeResultado as Tabela } from '../tipos';

/** Resultado do SQL em tabela. O plano do EXPLAIN (uma coluna, QUERY PLAN) mostra cada linha como está, em fonte monoespaçada. */
export default function TabelaDeResultado({ tabela, rotulo }: { tabela: Tabela; rotulo: string }) {
    const plano = tabela.cols.length === 1 && tabela.cols[0].t.toUpperCase() === 'QUERY PLAN';

    return (
        <div className={`tabela-rolagem${plano ? ' plano' : ''}`} tabIndex={0} role="region" aria-label={rotulo}>
            <table>
                <thead>
                    <tr>
                        {tabela.cols.map((c) => (
                            <th key={c.t} scope="col">
                                {c.t}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {tabela.lin.length === 0 ? (
                        <tr>
                            <td colSpan={Math.max(1, tabela.cols.length)} className="suave">
                                Nenhuma linha.
                            </td>
                        </tr>
                    ) : (
                        tabela.lin.map((l, i) => (
                            <tr key={i}>
                                {l.cs.map((c, k) => (
                                    <td key={k}>{c.t}</td>
                                ))}
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}
