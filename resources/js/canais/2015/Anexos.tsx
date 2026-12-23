import type { Anexo } from '../tipos';

/** Ícone chapado de arquivo, com a extensão escrita: o jeito das listas de anexo de 2015. */
function IconeDeArquivo({ extensao }: { extensao: string }) {
    return (
        <svg className="c15-anexo-icone" viewBox="0 0 32 40" aria-hidden="true">
            <path d="M2 2h20l8 8v28H2z" fill="#F7F7F5" stroke="#59606E" strokeWidth="2" />
            <path d="M22 2v8h8" fill="#E3E3DF" stroke="#59606E" strokeWidth="2" />
            <rect x="0" y="22" width="26" height="12" fill="#23272F" />
            <text x="13" y="31" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="600" fill="#FFD84A">
                {extensao.slice(0, 4).toUpperCase()}
            </text>
        </svg>
    );
}

function extensaoDe(titulo: string): string {
    const m = /\.([a-z0-9]{1,4})(?:\b|$)/i.exec(titulo);
    return m ? m[1] : 'arq';
}

/** Anexos de 2015: bloco de código escuro (o do editor), log, tabela, imagem e arquivo para baixar. */
export function Anexos({ anexos }: { anexos: Anexo[] }) {
    return (
        <div className="c15-anexos">
            {anexos.map((a, i) => {
                switch (a.tipo) {
                    case 'codigo':
                    case 'log':
                        return (
                            <figure key={i} className={`c15-anexo c15-anexo-${a.tipo}`} aria-label={`Anexo: ${a.titulo}`}>
                                <figcaption>
                                    <span className="c15-anexo-tipo">{a.tipo === 'log' ? 'log' : a.linguagem}</span>
                                    {a.titulo}
                                </figcaption>
                                <pre>
                                    <code>{a.conteudo}</code>
                                </pre>
                            </figure>
                        );
                    case 'tabela':
                        return (
                            <figure key={i} className="c15-anexo c15-anexo-tabela" aria-label={`Anexo: ${a.titulo}`}>
                                <figcaption>{a.titulo}</figcaption>
                                <div className="c15-tabela-rolagem">
                                    <table>
                                        <thead>
                                            <tr>
                                                {a.colunas.map((c) => (
                                                    <th key={c} scope="col">
                                                        {c}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {a.linhas.map((l, j) => (
                                                <tr key={j}>
                                                    {l.map((c, k) => (
                                                        <td key={k}>{c}</td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </figure>
                        );
                    case 'imagem':
                        return (
                            <figure key={i} className="c15-anexo c15-anexo-imagem" aria-label={`Anexo: ${a.titulo}`}>
                                {a.svg ? (
                                    // data: URI dentro de <img>: o navegador não roda script de SVG carregado assim.
                                    <img src={`data:image/svg+xml;utf8,${encodeURIComponent(a.svg)}`} alt={a.descricao} />
                                ) : (
                                    <span className="c15-imagem-vazia" aria-hidden="true" />
                                )}
                                <figcaption>
                                    <strong>{a.titulo}.</strong> {a.descricao}
                                </figcaption>
                            </figure>
                        );
                    case 'arquivo':
                        return (
                            <figure key={i} className="c15-anexo c15-anexo-arquivo" aria-label={`Anexo: arquivo ${a.titulo}, ${a.tamanho}`}>
                                <IconeDeArquivo extensao={extensaoDe(a.titulo)} />
                                <figcaption>
                                    <span className="c15-arquivo-nome">{a.titulo}</span>
                                    <span className="c15-arquivo-tamanho">{a.tamanho}</span>
                                </figcaption>
                            </figure>
                        );
                }
            })}
        </div>
    );
}
