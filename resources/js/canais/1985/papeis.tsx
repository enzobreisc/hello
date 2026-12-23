import { type CSSProperties, Fragment, type ReactNode } from 'react';

import type { Anexo, MensagemDeTarefa } from '../tipos';
import { type Chegada, type Papel, doJogador, remetente } from './modelo';
import { Linhas, formatarLinha, paragrafos } from './texto';

/** Cada pedaço impresso recebe a ordem dele: a impressora revela um por vez. */
function contador() {
    let i = 0;
    return () => ({ '--i': i++ }) as CSSProperties;
}

type Ordem = ReturnType<typeof contador>;

interface PapelProps {
    mensagem: MensagemDeTarefa;
    papel: Papel;
    chegada: Chegada | null;
    nomeDoJogador: string;
    numero: number;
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
        <span className={`c85-carimbo c85-carimbo-${c.classe}`} role="img" aria-label={`Carimbo: ${c.texto.toLowerCase()}`}>
            {c.texto}
        </span>
    );
}

function SeloDeLeitura({ lida }: { lida: boolean }) {
    return (
        <span className={`c85-selo ${lida ? 'c85-selo-lido' : 'c85-selo-novo'}`}>{lida ? 'LIDO' : 'NÃO LIDO'}</span>
    );
}

function Corpo({ corpo, ordem, chave }: { corpo: string; ordem: Ordem; chave: string }) {
    return (
        <>
            {paragrafos(corpo).map((linhas, i) => (
                <p key={i} className="c85-linha c85-paragrafo" style={ordem()}>
                    <Linhas linhas={linhas} chave={`${chave}${i}`} />
                </p>
            ))}
        </>
    );
}

/** Anexos impressos: listagem numerada, saída, tabela, desenho grampeado ou disquete. */
export function Anexos({ anexos, ordem = contador() }: { anexos: Anexo[]; ordem?: Ordem }) {
    return (
        <div className="c85-anexos">
            {anexos.map((a, i) => (
                <Fragment key={i}>{AnexoImpresso({ anexo: a, ordem })}</Fragment>
            ))}
        </div>
    );
}

function AnexoImpresso({ anexo, ordem }: { anexo: Anexo; ordem: Ordem }): ReactNode {
    const titulo = (
        <p className="c85-linha c85-anexo-titulo" style={ordem()}>
            ANEXO: {anexo.titulo}
        </p>
    );
    switch (anexo.tipo) {
        case 'codigo':
        case 'log': {
            const linhas = anexo.conteudo.replace(/\r\n?/g, '\n').split('\n');
            return (
                <figure className={`c85-anexo c85-anexo-${anexo.tipo}`} aria-label={`Anexo: ${anexo.titulo}`}>
                    {titulo}
                    <pre className="c85-listagem">
                        {linhas.map((l, i) => (
                            <span key={i} className="c85-linha" style={ordem()}>
                                {anexo.tipo === 'codigo' && <span className="c85-num">{String(i + 1).padStart(4, ' ')}:</span>}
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
                <figure className="c85-anexo c85-anexo-tabela" aria-label={`Anexo: ${anexo.titulo}`}>
                    {titulo}
                    <table className="c85-tabela">
                        <thead>
                            <tr className="c85-linha" style={ordem()}>
                                {anexo.colunas.map((c) => (
                                    <th key={c} scope="col">
                                        {c}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {anexo.linhas.map((l, i) => (
                                <tr key={i} className="c85-linha" style={ordem()}>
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
                <figure className="c85-anexo c85-anexo-imagem c85-linha" style={ordem()} aria-label={`Anexo: ${anexo.titulo}`}>
                    <span className="c85-grampo" aria-hidden="true" />
                    {anexo.svg ? (
                        // data: URI dentro de <img>: o navegador não roda script de SVG carregado assim.
                        <img src={`data:image/svg+xml;utf8,${encodeURIComponent(anexo.svg)}`} alt={anexo.descricao} />
                    ) : null}
                    <figcaption>
                        <strong>{anexo.titulo}.</strong> {anexo.descricao}
                    </figcaption>
                </figure>
            );
        case 'arquivo':
            return (
                <figure className="c85-anexo c85-anexo-arquivo c85-linha" style={ordem()} aria-label={`Anexo: disquete ${anexo.titulo}, ${anexo.tamanho}`}>
                    <svg className="c85-disquete" viewBox="0 0 120 120" aria-hidden="true">
                        <rect x="4" y="4" width="112" height="112" fill="#2B2A25" />
                        <circle cx="60" cy="64" r="16" fill="#4B4433" />
                        <circle cx="60" cy="64" r="7" fill="#6B4A32" />
                        <rect x="52" y="86" width="16" height="26" rx="8" fill="#4B4433" />
                        <rect x="16" y="12" width="88" height="30" fill="#F2F0E8" />
                        <path d="M20 22H96M20 30H80" stroke="#A9BEDD" strokeWidth="1.5" />
                        <rect x="4" y="30" width="6" height="10" fill="#6B4A32" />
                    </svg>
                    <figcaption>
                        <span className="c85-disquete-rotulo">{anexo.titulo}</span>
                        <span>Disquete 5¼, {anexo.tamanho}</span>
                    </figcaption>
                </figure>
            );
    }
}

/** Memorando ou listagem do CPD em formulário contínuo, com furos laterais e zebrado. */
export function FormularioContinuo({ mensagem: m, papel, chegada, nomeDoJogador, numero, lida }: PapelProps) {
    const ordem = contador();
    const r = remetente(m.de);
    const ehListagem = papel === 'listagem';
    const blocos = (
        <>
            <header className="c85-timbre c85-linha" style={ordem()}>
                <span className="c85-timbre-sigla">CPD</span>
                <span className="c85-timbre-nome">
                    CENTRO DE PROCESSAMENTO DE DADOS
                    <br />
                    {ehListagem ? 'LISTAGEM DE SERVIÇO' : 'MEMORANDO INTERNO'} Nº {String(numero).padStart(3, '0')}/85
                </span>
            </header>
            <dl className="c85-campos">
                <div className="c85-linha" style={ordem()}>
                    <dt>DE</dt>
                    <dd>{r ? `${r.nome}, ${r.papel}` : m.de.nome}</dd>
                </div>
                <div className="c85-linha" style={ordem()}>
                    <dt>PARA</dt>
                    <dd>{nomeDoJogador}, programação</dd>
                </div>
                <div className="c85-linha" style={ordem()}>
                    <dt>DATA</dt>
                    <dd>{m.hora}</dd>
                </div>
                {m.assunto && (
                    <div className="c85-linha" style={ordem()}>
                        <dt>ASSUNTO</dt>
                        <dd>{m.assunto}</dd>
                    </div>
                )}
            </dl>
            <hr className="c85-linha c85-regua" style={ordem()} />
            <div className="c85-corpo">
                {/* Chamadas diretas, não <Componente>: o contador precisa andar na ordem do papel. */}
                {Corpo({ corpo: m.corpo, ordem, chave: m.id })}
            </div>
            {m.pedido && (
                <p className="c85-linha c85-pedido" style={ordem()}>
                    <span>A FAZER:</span> {m.pedido}
                </p>
            )}
            {m.anexos && m.anexos.length > 0 && (
                <div className="c85-anexos">
                    {m.anexos.map((a, i) => (
                        <Fragment key={i}>{AnexoImpresso({ anexo: a, ordem })}</Fragment>
                    ))}
                </div>
            )}
            <p className="c85-linha c85-rodape-form" style={ordem()}>
                -- fim do {ehListagem ? 'relatório' : 'memorando'} --
            </p>
        </>
    );
    const total = (ordem() as Record<string, number>)['--i'];
    return (
        <article
            className={`c85-papel c85-form c85-form-${papel}`}
            data-chegada={chegada ?? undefined}
            style={{ '--total': total } as CSSProperties}
            aria-label={`${ehListagem ? 'Listagem' : 'Memorando'} de ${r?.nome ?? m.de.nome}${m.assunto ? `: ${m.assunto}` : ''}`}
        >
            <span className="c85-furos" aria-hidden="true" />
            <div className="c85-form-miolo">{blocos}</div>
            <span className="c85-furos c85-furos-dir" aria-hidden="true" />
            <div className="c85-marcas">
                <SeloDeLeitura lida={lida} />
                <Carimbo m={m} />
            </div>
        </article>
    );
}

/** Bilhete adesivo, escrito à caneta. O do jogador é a cópia em papel carbono. */
export function Bilhete({ mensagem: m, chegada, lida }: PapelProps) {
    const r = remetente(m.de);
    const seu = doJogador(m.de);
    return (
        <article
            className={`c85-papel c85-bilhete ${seu ? 'c85-bilhete-copia' : ''}`}
            data-chegada={chegada ?? undefined}
            aria-label={seu ? 'Cópia do seu bilhete' : `Bilhete de ${r?.nome ?? m.de.nome}`}
        >
            <p className="c85-bilhete-cabeca">
                {seu ? 'CÓPIA · seu bilhete' : `De ${r?.nome}`} <span>· {m.hora}</span>
            </p>
            <div className="c85-bilhete-texto">
                {paragrafos(m.corpo).map((linhas, i) => (
                    <p key={i}>
                        <Linhas linhas={linhas} chave={`${m.id}${i}`} />
                    </p>
                ))}
            </div>
            {m.pedido && <p className="c85-bilhete-pedido">→ {m.pedido}</p>}
            {m.anexos && m.anexos.length > 0 && <Anexos anexos={m.anexos} />}
            <div className="c85-marcas">
                {!seu && <SeloDeLeitura lida={lida} />}
                <Carimbo m={m} />
            </div>
        </article>
    );
}

/** A ligação: o telefone fora do gancho e a fala em balão, presa ao fone pela linha de voz. */
export function Ligacao({ mensagem: m, chegada, lida }: PapelProps) {
    const r = remetente(m.de);
    let n = 0;
    return (
        <article className="c85-papel c85-ligacao" data-chegada={chegada ?? undefined} aria-label={`Ligação de ${r?.nome ?? m.de.nome}`}>
            <header className="c85-ligacao-cabeca">
                <span className="c85-ligacao-rotulo">LIGAÇÃO · {m.hora}</span>
                <span className="c85-ligacao-quem">
                    {r?.nome}
                    {r ? `, ${r.papel}` : ''}
                </span>
                <span className="c85-ligacao-marcas">
                    <Carimbo m={m} />
                    <SeloDeLeitura lida={lida} />
                </span>
            </header>
            <div className="c85-ligacao-cena">
                <svg className="c85-linha-de-voz" viewBox="0 0 130 130" aria-hidden="true">
                    <path
                        d="M40 104 C 30 92, 56 92, 50 80 S 38 60, 60 58 S 82 76, 92 68 S 108 84, 128 85"
                        fill="none"
                        stroke="#7D2F3A"
                        strokeWidth="4"
                        strokeLinecap="round"
                    />
                    <g transform="translate(6 96) rotate(-24 34 14)">
                        <path d="M2 22Q0 6 18 4H52Q70 6 68 22L60 28Q54 24 48 25L44 18H26L22 25Q16 24 10 28Z" fill="#7D2F3A" />
                        <rect x="24" y="8" width="22" height="7" fill="#8C1D1D" rx="3" />
                    </g>
                </svg>
                <blockquote className="c85-balao">
                    {paragrafos(m.corpo).map((linhas, i) => (
                        <p key={i}>
                            {linhas.map((l, j) => (
                                <Fragment key={j}>
                                    {j > 0 && <br />}
                                    {formatarLinha(l, `${m.id}${i}${j}`).flatMap((no, k) =>
                                        typeof no === 'string'
                                            ? no.split(/(\s+)/).map((pal, w) =>
                                                  pal === '' || /^\s+$/.test(pal) ? (
                                                      pal
                                                  ) : (
                                                      <span key={`${k}-${w}`} className="c85-palavra" style={{ '--i': n++ } as CSSProperties}>
                                                          {pal}
                                                      </span>
                                                  ),
                                              )
                                            : [
                                                  <span key={k} className="c85-palavra" style={{ '--i': n++ } as CSSProperties}>
                                                      {no}
                                                  </span>,
                                              ],
                                    )}
                                </Fragment>
                            ))}
                        </p>
                    ))}
                </blockquote>
            </div>
            {m.pedido && <p className="c85-ligacao-anotado">Anotado no caderno: {m.pedido}</p>}
            {m.anexos && m.anexos.length > 0 && <Anexos anexos={m.anexos} />}
        </article>
    );
}
