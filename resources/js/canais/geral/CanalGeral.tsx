import './canalGeral.css';

import { useEffect, useMemo, useRef } from 'react';

import { Linhas, paragrafos, resumo, textoPlano } from '../1985/texto';
import { comRespostasDoJogador } from '../conversa';
import type { Anexo, CanalProps, MensagemDeTarefa } from '../tipos';

const doJogador = (m: MensagemDeTarefa) => !('papel' in m.de);

function AnexoDaMensagem({ a }: { a: Anexo }) {
    return (
        <figure className="cg-anexo" data-tipo={a.tipo}>
            <figcaption>{a.titulo}</figcaption>
            {(a.tipo === 'codigo' || a.tipo === 'log') && <pre>{a.conteudo}</pre>}
            {a.tipo === 'tabela' && (
                <table>
                    <thead>
                        <tr>
                            {a.colunas.map((c) => (
                                <th key={c}>{c}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {a.linhas.map((l, i) => (
                            <tr key={i}>
                                {l.map((c, j) => (
                                    <td key={j}>{c}</td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
            {a.tipo === 'imagem' && <p className="cg-anexo-descricao">{a.descricao}</p>}
            {a.tipo === 'arquivo' && <p className="cg-anexo-descricao">Arquivo, {a.tamanho}</p>}
        </figure>
    );
}

/**
 * A mesa de uma época sem canal próprio ainda: uma lista de conversas e o texto aberto, com as cores e a fonte da época
 * (variáveis --ep-*). Cumpre o mesmo contrato dos canais, então a página não muda quando o canal verdadeiro chegar.
 */
export default function CanalGeral({ era, mensagens: recebidas, respostas, ativaId, lidas, novaId = null, reduzirMovimento, onAbrir, onResponder }: CanalProps) {
    const mensagens = useMemo(() => (respostas ? comRespostasDoJogador(recebidas, respostas) : recebidas), [recebidas, respostas]);
    const ativa = mensagens.find((m) => m.id === ativaId) ?? null;
    const respondida = ativa ? mensagens.find((x) => doJogador(x) && x.respondeA === ativa.id) : undefined;
    const podeResponder = !!onResponder && !!ativa && !doJogador(ativa) && !!ativa.respostas?.length;
    const leitura = useRef<HTMLElement>(null);

    useEffect(() => {
        leitura.current?.scrollTo?.({ top: 0 });
    }, [ativaId]);

    const naoLidas = mensagens.filter((m) => !doJogador(m) && !lidas.has(m.id)).length;

    return (
        <section className="cg" data-epoca={String(era)} data-reduzir={reduzirMovimento || undefined} aria-label={`Mesa do dev, ${era}`}>
            <nav className="cg-lista" aria-label="Conversas">
                <h2>
                    Mensagens <span>{naoLidas > 0 ? `${naoLidas} ${naoLidas === 1 ? 'nova' : 'novas'}` : 'tudo lido'}</span>
                </h2>
                {mensagens.length === 0 ? (
                    <p className="cg-vazia">Nada por aqui ainda.</p>
                ) : (
                    <ol>
                        {[...mensagens].reverse().map((m) => {
                            const nova = !doJogador(m) && !lidas.has(m.id);
                            const de = 'papel' in m.de ? m.de : null;
                            return (
                                <li key={m.id} data-nova={nova || undefined} data-chegando={(m.id === novaId && !reduzirMovimento) || undefined}>
                                    <button type="button" onClick={() => onAbrir(m.id)} aria-current={m.id === ativaId ? 'true' : undefined}>
                                        <span className="cg-ponto" style={{ background: de?.cor ?? 'var(--ep-contorno, currentColor)' }} aria-hidden="true" />
                                        <span className="cg-item">
                                            <span className="cg-de">{de?.nome ?? 'Sua resposta'}</span>
                                            <span className="cg-assunto">{m.assunto ?? resumo(m.corpo, 60)}</span>
                                        </span>
                                        <span className="cg-hora">
                                            {m.hora.split('·').pop()?.trim()}
                                            {nova && <b> · nova</b>}
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </nav>

            <article className="cg-leitura" ref={leitura} aria-label={ativa ? `Mensagem de ${'papel' in ativa.de ? ativa.de.nome : 'você'}` : 'Nada aberto'} tabIndex={-1}>
                {ativa ? (
                    <div key={ativa.id} className="cg-aberta" data-chegada={ativa.id === novaId ? (reduzirMovimento ? 'fade' : 'sobe') : undefined}>
                        <header>
                            <span className="cg-ponto grande" style={{ background: 'papel' in ativa.de ? ativa.de.cor : undefined }} aria-hidden="true" />
                            <div>
                                <h3>{ativa.assunto ?? ('papel' in ativa.de ? ativa.de.nome : 'Você')}</h3>
                                <p>
                                    {'papel' in ativa.de ? `${ativa.de.nome}, ${ativa.de.papel}` : 'Você'} · {ativa.hora}
                                    {ativa.urgencia === 'alta' && <b className="cg-urgente"> · urgente</b>}
                                </p>
                            </div>
                        </header>
                        <div className="cg-corpo">
                            {paragrafos(ativa.corpo).map((p, i) => (
                                <p key={i}>
                                    <Linhas linhas={p} chave={`${ativa.id}-${i}`} />
                                </p>
                            ))}
                        </div>
                        {ativa.anexos?.map((a, i) => <AnexoDaMensagem key={i} a={a} />)}
                        {ativa.pedido && (
                            <p className="cg-pedido">
                                <b>Pedido</b> {ativa.pedido}
                            </p>
                        )}
                        {podeResponder && (
                            <section className="cg-respostas" aria-label="Respostas">
                                {respondida ? (
                                    <p className="cg-respondido">Você respondeu: “{textoPlano(respondida.corpo)}”</p>
                                ) : (
                                    <>
                                        <h4>
                                            Responder <span>(opcional, muda só o tom)</span>
                                        </h4>
                                        <ul>
                                            {ativa.respostas!.map((r) => (
                                                <li key={r.id}>
                                                    <button type="button" onClick={() => onResponder!(ativa.id, r.id)}>
                                                        {r.texto}
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    </>
                                )}
                            </section>
                        )}
                    </div>
                ) : (
                    <p className="cg-vazia">{mensagens.length === 0 ? 'Nenhuma demanda por enquanto.' : 'Escolha uma conversa para ler.'}</p>
                )}
            </article>
        </section>
    );
}
