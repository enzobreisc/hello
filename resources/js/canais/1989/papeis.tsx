import { type CSSProperties, Fragment, type ReactNode } from 'react';

import { Linhas, formatarLinha, paragrafos } from '../1985/texto';
import type { Anexo, MensagemDeTarefa } from '../tipos';
import { type Chegada, cabecalhoDoFax, comNome, doJogador, horaCurta, remetente } from './modelo';

/** Cada pedaço recebe a ordem dele: o fax, o modem e a impressora revelam um por vez, de cima para baixo. */
export function contador() {
    let i = 0;
    return () => ({ '--i': i++ }) as CSSProperties;
}

type Ordem = ReturnType<typeof contador>;
type Suporte = 'papel' | 'terminal';

export interface PapelProps {
    mensagem: MensagemDeTarefa;
    mensagens: readonly MensagemDeTarefa[];
    chegada: Chegada | null;
    nomeDoJogador: string;
    lida: boolean;
}

/** O carimbo da mensagem, quando há: urgência alta, cobrança ou elogio. Sempre com texto. */
export function carimboDa(m: MensagemDeTarefa): { texto: string; classe: string } | null {
    if (m.urgencia === 'alta' || m.tipo === 'urgencia') return { texto: 'URGENTE', classe: 'urgente' };
    if (m.tipo === 'cobranca') return { texto: 'COBRANÇA', classe: 'cobranca' };
    if (m.tipo === 'elogio') return { texto: 'CONFERIDO', classe: 'elogio' };
    return null;
}

function Carimbo({ m }: { m: MensagemDeTarefa }) {
    const c = carimboDa(m);
    if (!c) return null;
    return (
        <span className={`c89-carimbo c89-carimbo-${c.classe}`} role="img" aria-label={`Carimbo: ${c.texto.toLowerCase()}`}>
            {c.texto}
        </span>
    );
}

function SeloDeLeitura({ lida }: { lida: boolean }) {
    return <span className={`c89-selo ${lida ? 'c89-selo-lido' : 'c89-selo-novo'}`}>{lida ? 'LIDO' : 'NÃO LIDO'}</span>;
}

/** Corpo em parágrafos, com `{nome}` trocado pelo nome do jogador. Chamado como função para o contador andar na ordem. */
function corpo(m: MensagemDeTarefa, nome: string, ordem: Ordem, classe = 'c89-linha c89-paragrafo') {
    return paragrafos(comNome(m.corpo, nome)).map((linhas, i) => (
        <p key={i} className={classe} style={ordem()}>
            <Linhas linhas={linhas} chave={`${m.id}${i}`} />
        </p>
    ));
}

/** Anexos: no papel, listagem numerada, tabela, desenho grampeado e disquete; no terminal, tudo em texto. */
export function anexos(lista: Anexo[] | undefined, suporte: Suporte, ordem: Ordem): ReactNode {
    if (!lista?.length) return null;
    return (
        <div className={`c89-anexos c89-anexos-${suporte}`}>
            {lista.map((a, i) => (
                <Fragment key={i}>{anexo(a, suporte, ordem)}</Fragment>
            ))}
        </div>
    );
}

function anexo(a: Anexo, suporte: Suporte, ordem: Ordem): ReactNode {
    const titulo = (
        <p className="c89-linha c89-anexo-titulo" style={ordem()}>
            {suporte === 'terminal' ? `ANEXO ── ${a.titulo}` : `ANEXO: ${a.titulo}`}
        </p>
    );
    switch (a.tipo) {
        case 'codigo':
        case 'log': {
            const linhas = a.conteudo.replace(/\r\n?/g, '\n').split('\n');
            const largura = String(linhas.length).length;
            return (
                <figure className={`c89-anexo c89-anexo-${a.tipo}`} aria-label={`Anexo: ${a.titulo}`}>
                    {titulo}
                    <pre className="c89-listagem-texto">
                        {linhas.map((l, i) => (
                            <span key={i} className="c89-linha" style={ordem()}>
                                {a.tipo === 'codigo' && <span className="c89-num">{String(i + 1).padStart(largura, ' ')} </span>}
                                {l === '' ? ' ' : l}
                                {'\n'}
                            </span>
                        ))}
                    </pre>
                </figure>
            );
        }
        case 'tabela':
            return (
                <figure className="c89-anexo c89-anexo-tabela" aria-label={`Anexo: ${a.titulo}`}>
                    {titulo}
                    <table className="c89-tabela">
                        <thead>
                            <tr className="c89-linha" style={ordem()}>
                                {a.colunas.map((c) => (
                                    <th key={c} scope="col">
                                        {c}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {a.linhas.map((l, i) => (
                                <tr key={i} className="c89-linha" style={ordem()}>
                                    {l.map((c, j) => (
                                        <td key={j}>{c}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </figure>
            );
        case 'imagem':
            return (
                <figure className="c89-anexo c89-anexo-imagem c89-linha" style={ordem()} aria-label={`Anexo: ${a.titulo}`}>
                    {a.svg && suporte === 'papel' ? (
                        // data: URI dentro de <img>: o navegador não roda script de SVG carregado assim.
                        <img src={`data:image/svg+xml;utf8,${encodeURIComponent(a.svg)}`} alt={a.descricao} />
                    ) : null}
                    <figcaption>
                        <strong>{a.titulo}.</strong> {a.descricao}
                    </figcaption>
                </figure>
            );
        case 'arquivo':
            if (suporte === 'terminal') {
                return (
                    <p className="c89-linha c89-anexo c89-anexo-arquivo-texto" style={ordem()} aria-label={`Anexo: arquivo ${a.titulo}, ${a.tamanho}`}>
                        ARQUIVO PARA BAIXAR: {a.titulo} ({a.tamanho})
                    </p>
                );
            }
            return (
                <figure className="c89-anexo c89-anexo-arquivo c89-linha" style={ordem()} aria-label={`Anexo: disquete ${a.titulo}, ${a.tamanho}`}>
                    <svg className="c89-disquete" viewBox="0 0 120 120" aria-hidden="true">
                        <rect x="4" y="4" width="112" height="112" fill="#2B2A25" />
                        <circle cx="60" cy="66" r="16" fill="#6B6656" />
                        <circle cx="60" cy="66" r="7" fill="#B5AE97" />
                        <rect x="53" y="88" width="14" height="24" fill="#6B6656" />
                        <rect x="14" y="12" width="92" height="32" fill="#F5F0E0" />
                        <path d="M20 22H98M20 32H84" stroke="#E6E0CD" strokeWidth="1.5" />
                        <rect x="4" y="30" width="6" height="10" fill="#B5AE97" />
                    </svg>
                    <figcaption>
                        <span className="c89-disquete-rotulo">{a.titulo}</span>
                        <span>Disquete 5¼, {a.tamanho}</span>
                    </figcaption>
                </figure>
            );
    }
}

function total(ordem: Ordem): number {
    return (ordem() as Record<string, number>)['--i'];
}

/** Comunicação interna do banco: folha timbrada, datilografada, que chega pelo malote. */
export function Memorando({ mensagem: m, chegada, nomeDoJogador, lida }: PapelProps) {
    const ordem = contador();
    const r = remetente(m.de);
    const conteudo = (
        <>
            <header className="c89-timbre c89-linha" style={ordem()}>
                <span className="c89-timbre-banco">BANCO GAROA S.A.</span>
                <span className="c89-timbre-setor">Centro de Processamento de Dados · Comunicação interna</span>
            </header>
            <dl className="c89-campos">
                <div className="c89-linha" style={ordem()}>
                    <dt>De</dt>
                    <dd>{r ? `${r.nome}, ${r.papel}` : m.de.nome}</dd>
                </div>
                <div className="c89-linha" style={ordem()}>
                    <dt>Para</dt>
                    <dd>{nomeDoJogador}, laboratório de computação</dd>
                </div>
                <div className="c89-linha" style={ordem()}>
                    <dt>Data</dt>
                    <dd>{m.hora}</dd>
                </div>
                {m.assunto && (
                    <div className="c89-linha" style={ordem()}>
                        <dt>Assunto</dt>
                        <dd>{comNome(m.assunto, nomeDoJogador)}</dd>
                    </div>
                )}
            </dl>
            <div className="c89-corpo">{corpo(m, nomeDoJogador, ordem)}</div>
            {m.pedido && (
                <p className="c89-linha c89-pedido" style={ordem()}>
                    <span>Providência</span> {m.pedido}
                </p>
            )}
            {anexos(m.anexos, 'papel', ordem)}
        </>
    );
    return (
        <article
            className="c89-papel c89-memo"
            data-chegada={chegada ?? undefined}
            style={{ '--total': total(ordem) } as CSSProperties}
            aria-label={`Comunicação interna de ${r?.nome ?? m.de.nome}${m.assunto ? `: ${comNome(m.assunto, nomeDoJogador)}` : ''}`}
        >
            {conteudo}
            <div className="c89-marcas">
                <SeloDeLeitura lida={lida} />
                <Carimbo m={m} />
            </div>
        </article>
    );
}

/** Fax do banco: papel térmico, com a linha do aparelho no alto e o corte serrilhado embaixo. */
export function FaxFolha({ mensagem: m, mensagens, chegada, nomeDoJogador, lida }: PapelProps) {
    const ordem = contador();
    const r = remetente(m.de);
    const conteudo = (
        <>
            <p className="c89-fax-cab c89-linha" style={ordem()}>
                <span>{cabecalhoDoFax(m, mensagens)}</span>
                <span>CPD BANCO GAROA</span>
                <span>P.01</span>
            </p>
            <p className="c89-fax-titulo c89-linha" style={ordem()}>
                FAX
            </p>
            <dl className="c89-campos">
                <div className="c89-linha" style={ordem()}>
                    <dt>De</dt>
                    <dd>{r ? `${r.nome}, ${r.papel}` : m.de.nome}</dd>
                </div>
                {m.assunto && (
                    <div className="c89-linha" style={ordem()}>
                        <dt>Assunto</dt>
                        <dd>{comNome(m.assunto, nomeDoJogador)}</dd>
                    </div>
                )}
            </dl>
            <div className="c89-corpo">{corpo(m, nomeDoJogador, ordem)}</div>
            {m.pedido && (
                <p className="c89-linha c89-pedido" style={ordem()}>
                    <span>A fazer</span> {m.pedido}
                </p>
            )}
            {anexos(m.anexos, 'papel', ordem)}
            <p className="c89-linha c89-rodape" style={ordem()}>
                -- fim da transmissão --
            </p>
        </>
    );
    return (
        <article
            className="c89-papel c89-fax-folha"
            data-chegada={chegada ?? undefined}
            style={{ '--total': total(ordem) } as CSSProperties}
            aria-label={`Fax de ${r?.nome ?? m.de.nome}${m.assunto ? `: ${comNome(m.assunto, nomeDoJogador)}` : ''}`}
        >
            {conteudo}
            <div className="c89-marcas">
                <SeloDeLeitura lida={lida} />
                <Carimbo m={m} />
            </div>
        </article>
    );
}

/** Correio da BBS: a tela de texto do terminal, que o modem preenche linha a linha. */
export function CorreioBbs({ mensagem: m, mensagens, chegada, nomeDoJogador, lida }: PapelProps) {
    const ordem = contador();
    const r = remetente(m.de);
    const seu = doJogador(m.de);
    const numero = mensagens.findIndex((x) => x.id === m.id) + 41;
    const c = carimboDa(m);
    const de = seu ? nomeDoJogador : (r?.nome ?? m.de.nome);
    const conteudo = (
        <>
            <p className="c89-bbs-barra c89-linha" style={ordem()}>
                <span>TOCA BBS · CORREIO</span>
                <span>{seu ? 'MENSAGEM ENVIADA' : '2400 bps · nó 1'}</span>
            </p>
            <dl className="c89-bbs-cab">
                <div className="c89-linha" style={ordem()}>
                    <dt>Msg</dt>
                    <dd>
                        #{String(numero).padStart(4, '0')} {lida || seu ? '' : <span className="c89-bbs-nova">NOVA</span>}{' '}
                        {c && <span className={`c89-bbs-flag c89-bbs-flag-${c.classe}`}>[{c.texto}]</span>}
                    </dd>
                </div>
                <div className="c89-linha" style={ordem()}>
                    <dt>De</dt>
                    <dd>{de.toUpperCase()}</dd>
                </div>
                <div className="c89-linha" style={ordem()}>
                    <dt>Para</dt>
                    <dd>{seu ? 'resposta' : nomeDoJogador.toUpperCase()}</dd>
                </div>
                <div className="c89-linha" style={ordem()}>
                    <dt>Em</dt>
                    <dd>{m.hora}</dd>
                </div>
                {m.assunto && (
                    <div className="c89-linha" style={ordem()}>
                        <dt>Assunto</dt>
                        <dd>{comNome(m.assunto, nomeDoJogador)}</dd>
                    </div>
                )}
            </dl>
            <p className="c89-bbs-regua c89-linha" style={ordem()} aria-hidden="true">
                {'═'.repeat(64)}
            </p>
            <div className="c89-corpo">{corpo(m, nomeDoJogador, ordem)}</div>
            {m.pedido && (
                <p className="c89-linha c89-pedido" style={ordem()}>
                    <span>» A FAZER</span> {m.pedido}
                </p>
            )}
            {anexos(m.anexos, 'terminal', ordem)}
            <p className="c89-linha c89-rodape" style={ordem()}>
                -- fim da mensagem --<span className="c89-bbs-cursor" aria-hidden="true" />
            </p>
        </>
    );
    return (
        <article
            className={`c89-papel c89-bbs ${seu ? 'c89-bbs-sua' : ''}`}
            data-chegada={chegada ?? undefined}
            style={{ '--total': total(ordem) } as CSSProperties}
            aria-label={seu ? 'Sua resposta na BBS' : `Correio da BBS de ${r?.nome ?? m.de.nome}`}
        >
            <div className="c89-bbs-tela">{conteudo}</div>
        </article>
    );
}

/** Bilhete escrito no envelope de papel de um disquete. O do jogador é a resposta deixada na mesa. */
export function Envelope({ mensagem: m, chegada, nomeDoJogador, lida }: PapelProps) {
    const r = remetente(m.de);
    const seu = doJogador(m.de);
    const ordem = contador();
    return (
        <article
            className={`c89-papel c89-envelope ${seu ? 'c89-envelope-seu' : ''}`}
            data-chegada={chegada ?? undefined}
            aria-label={seu ? 'Seu bilhete' : `Bilhete de ${r?.nome ?? m.de.nome}`}
        >
            <p className="c89-envelope-cabeca">
                {seu ? 'Seu bilhete' : `De ${r?.nome}`} <span>· {horaCurta(m.hora)}</span>
            </p>
            <div className="c89-envelope-texto">{corpo(m, nomeDoJogador, ordem, '')}</div>
            {m.pedido && <p className="c89-envelope-pedido">→ {m.pedido}</p>}
            {anexos(m.anexos, 'papel', ordem)}
            <div className="c89-marcas">
                {!seu && <SeloDeLeitura lida={lida} />}
                <Carimbo m={m} />
            </div>
        </article>
    );
}

/** Listagem da impressora matricial do laboratório, em formulário contínuo. */
export function Listagem({ mensagem: m, chegada, nomeDoJogador, lida }: PapelProps) {
    const ordem = contador();
    const r = remetente(m.de);
    const conteudo = (
        <>
            <p className="c89-linha c89-listagem-cab" style={ordem()}>
                LABORATÓRIO DE COMPUTAÇÃO · LISTAGEM · {horaCurta(m.hora)}
            </p>
            <p className="c89-linha" style={ordem()}>
                IMPRESSO POR: {(r?.nome ?? m.de.nome).toUpperCase()} · PARA: {nomeDoJogador.toUpperCase()}
            </p>
            <div className="c89-corpo">{corpo(m, nomeDoJogador, ordem)}</div>
            {m.pedido && (
                <p className="c89-linha c89-pedido" style={ordem()}>
                    <span>A FAZER</span> {m.pedido}
                </p>
            )}
            {anexos(m.anexos, 'papel', ordem)}
            <p className="c89-linha c89-rodape" style={ordem()}>
                -- fim da listagem --
            </p>
        </>
    );
    return (
        <article
            className="c89-papel c89-form"
            data-chegada={chegada ?? undefined}
            style={{ '--total': total(ordem) } as CSSProperties}
            aria-label={`Listagem de ${r?.nome ?? m.de.nome}`}
        >
            <span className="c89-furos" aria-hidden="true" />
            <div className="c89-form-miolo">{conteudo}</div>
            <span className="c89-furos c89-furos-dir" aria-hidden="true" />
            <div className="c89-marcas">
                <SeloDeLeitura lida={lida} />
                <Carimbo m={m} />
            </div>
        </article>
    );
}

/** A ligação: o fone fora do gancho e a fala em balão, palavra por palavra. */
export function Ligacao({ mensagem: m, chegada, nomeDoJogador, lida }: PapelProps) {
    const r = remetente(m.de);
    let n = 0;
    const palavra = (no: ReactNode, chave: string) => (
        <span key={chave} className="c89-palavra" style={{ '--i': n++ } as CSSProperties}>
            {no}
        </span>
    );
    return (
        <article className="c89-papel c89-ligacao" data-chegada={chegada ?? undefined} aria-label={`Ligação de ${r?.nome ?? m.de.nome}`}>
            <header className="c89-ligacao-cabeca">
                <span className="c89-ligacao-rotulo">LIGAÇÃO · {horaCurta(m.hora)}</span>
                <span className="c89-ligacao-quem">
                    {r?.nome}
                    {r ? `, ${r.papel}` : ''}
                </span>
                <span className="c89-ligacao-marcas">
                    <Carimbo m={m} />
                    <SeloDeLeitura lida={lida} />
                </span>
            </header>
            <div className="c89-ligacao-cena">
                <svg className="c89-fio" viewBox="0 0 130 130" aria-hidden="true">
                    <path
                        d="M40 104 C 30 92, 56 92, 50 80 S 38 60, 60 58 S 82 76, 92 68 S 108 84, 128 85"
                        fill="none"
                        stroke="#8B8470"
                        strokeWidth="4"
                        strokeLinecap="square"
                    />
                    <g transform="translate(6 96) rotate(-24 34 14)">
                        <path d="M2 22Q0 6 18 4H52Q70 6 68 22L60 28Q54 24 48 25L44 18H26L22 25Q16 24 10 28Z" fill="#E6E0CD" stroke="#8B8470" strokeWidth="2" />
                        <rect x="24" y="8" width="22" height="6" fill="#B5AE97" />
                    </g>
                </svg>
                <blockquote className="c89-balao">
                    {paragrafos(comNome(m.corpo, nomeDoJogador)).map((linhas, i) => (
                        <p key={i}>
                            {linhas.map((l, j) => (
                                <Fragment key={j}>
                                    {j > 0 && <br />}
                                    {formatarLinha(l, `${m.id}${i}${j}`).flatMap((no, k) =>
                                        typeof no === 'string'
                                            ? no.split(/(\s+)/).map((pal, w) => (pal === '' || /^\s+$/.test(pal) ? pal : palavra(pal, `${k}-${w}`)))
                                            : [palavra(no, String(k))],
                                    )}
                                </Fragment>
                            ))}
                        </p>
                    ))}
                </blockquote>
            </div>
            {m.pedido && <p className="c89-ligacao-anotado">Anotado no bloco: {m.pedido}</p>}
            {anexos(m.anexos, 'papel', contador())}
        </article>
    );
}
