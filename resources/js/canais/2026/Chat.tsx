import { useEffect, useRef, useState } from 'react';

import type { MensagemDeTarefa, Remetente } from '../tipos';
import { ListaDeAnexos } from './Anexos';
import type { Mesa } from './contexto';
import { Alfinete } from './desenhos';
import { APP_DE_CHAT, CANAIS_DE_AMBIENTE, EMPRESA, PESSOAS } from './elenco';
import { Avatar, BarraDeReagir, Digitando, EstadoEscrito, Reacoes, RespostasRapidas } from './pecas';
import { ehAgente, noFio, raizDoFio, remetente } from './superficie';
import { Corpo, mencionaJogador, previa } from './texto';

const ROTULO_DO_TIPO: Partial<Record<MensagemDeTarefa['tipo'], string>> = {
    cobranca: 'cobrança',
    urgencia: 'urgente',
    elogio: 'elogio',
};

function MensagemDoChat({ m, mesa, agrupada, noFioDaRaiz, compacta }: { m: MensagemDeTarefa; mesa: Mesa; agrupada: boolean; noFioDaRaiz?: boolean; compacta?: boolean }) {
    const r = remetente(m);
    const eu = r === null;
    const nome = eu ? mesa.nomeDoJogador : r.nome;
    const cor = eu ? '#FFB23E' : r.cor;
    const id = eu ? 'voce' : r.id;
    const respondida = mesa.respostaDe(m.id) !== null;
    const ativa = mesa.ativaId === m.id;
    const nova = !eu && !mesa.lidas.has(m.id);
    const mencao = mencionaJogador(m.corpo, mesa.nomeDoJogador);
    const rotulo = ROTULO_DO_TIPO[m.tipo];

    return (
        <li
            className="c26-msg"
            tabIndex={0}
            data-agrupada={agrupada ? '' : undefined}
            data-ativa={ativa ? '' : undefined}
            data-nova={nova ? '' : undefined}
            data-mencao={mencao ? '' : undefined}
            data-chegando={mesa.chegandoId === m.id ? '' : undefined}
            data-urgencia={m.urgencia}
            aria-current={ativa ? 'true' : undefined}
        >
            <div className="c26-msg-lado">{agrupada ? <span className="c26-msg-hora-lado">{m.hora}</span> : <Avatar id={id} nome={nome} cor={cor} estado={eu ? 'plantao' : undefined} />}</div>
            <div className="c26-msg-conteudo">
                {!agrupada && (
                    <div className="c26-msg-cabeca">
                        {nova && <span className="c26-ponto-nova" title="não lida" />}
                        <strong className="c26-msg-nome">{nome}</strong>
                        {nova && <span className="visualmente-oculto">(não lida)</span>}
                        {ehAgente(m) && <span className="c26-selo-agente">agente</span>}
                        {r?.id === 'otavio' && <span className="c26-selo-externo">cliente</span>}
                        <time className="c26-msg-hora">{m.hora}</time>
                        {m.etapa !== null && noFioDaRaiz && <span className="c26-selo-etapa">etapa {m.etapa} de 3</span>}
                        {rotulo && <span className="c26-selo-tipo" data-tipo={m.tipo}>{rotulo}</span>}
                    </div>
                )}
                {/* O corpo é o alvo de clique: abrir a mensagem marca como lida e alimenta o enunciado. */}
                <button type="button" className="c26-msg-corpo" onClick={() => mesa.abrir(m.id)}>
                    <Corpo texto={m.corpo} nomeDoJogador={mesa.nomeDoJogador} />
                </button>
                {m.pedido && !compacta && (ativa || m.tipo === 'demanda') && (
                    <p className="c26-pedido">
                        <span>o pedido</span> {m.pedido}
                    </p>
                )}
                {compacta ? (
                    (m.anexos?.length ?? 0) > 0 && <p className="c26-compacta">{m.anexos?.length} {m.anexos?.length === 1 ? 'anexo' : 'anexos'} na mensagem do canal</p>
                ) : (
                    <>
                        <ListaDeAnexos anexos={m.anexos ?? []} onAbrir={(i, b) => mesa.abrirAnexo(m, i, b)} />
                        <Reacoes mensagem={m} minhas={mesa.reacoesDe(m.id)} respondida={respondida} onReagir={(k) => mesa.reagir(m, k)} />
                        {!respondida && !eu && <RespostasRapidas mensagem={m} onResponder={(rid) => mesa.responder(m, rid)} />}
                    </>
                )}
            </div>
            {!eu && !compacta && <BarraDeReagir minhas={mesa.reacoesDe(m.id)} onReagir={(k) => mesa.reagir(m, k)} nome={nome} />}
        </li>
    );
}

function Lista({ mensagens, mesa, noFioDaRaiz }: { mensagens: MensagemDeTarefa[]; mesa: Mesa; noFioDaRaiz?: boolean }) {
    const primeiraNova = mensagens.findIndex((m) => m.de.id !== 'voce' && !mesa.lidas.has(m.id));
    return (
        <ol className="c26-lista">
            {mensagens.map((m, i) => {
                const ant = mensagens[i - 1];
                const agrupada = !!ant && ant.de.id === m.de.id && ant.hora === m.hora && i !== primeiraNova && m.etapa === ant.etapa;
                return (
                    <FragmentoComDivisor key={m.id} divisor={i === primeiraNova && i > 0}>
                        <MensagemDoChat m={m} mesa={mesa} agrupada={agrupada} noFioDaRaiz={noFioDaRaiz} compacta={noFioDaRaiz && i === 0 && m.etapa === null} />
                    </FragmentoComDivisor>
                );
            })}
        </ol>
    );
}

function FragmentoComDivisor({ divisor, children }: { divisor: boolean; children: React.ReactNode }) {
    return (
        <>
            {divisor && (
                <li className="c26-divisor-novas" aria-hidden="true">
                    <span>novas</span>
                </li>
            )}
            {children}
        </>
    );
}

function rolarParaOFim(el: HTMLElement | null, reduzir: boolean) {
    if (!el || typeof el.scrollTo !== 'function') return;
    el.scrollTo({ top: el.scrollHeight, behavior: reduzir ? 'auto' : 'smooth' });
}

interface PropsDoChat {
    mensagens: MensagemDeTarefa[];
    /** Etapas que chegaram por outra superfície (celular, e-mail): viram um aviso curto no fio. */
    deFora?: MensagemDeTarefa[];
    canal: string;
    mesa: Mesa;
    hora: string;
}

export default function Chat({ mensagens, deFora = [], canal, mesa, hora }: PropsDoChat) {
    const [vendo, setVendo] = useState<string>(canal);
    const visiveis = mensagens.filter((m) => m.id !== mesa.digitandoId);
    const raiz = raizDoFio(visiveis);
    const doCanal = raiz ? visiveis.filter((m) => !noFio(m)) : visiveis;
    const fio = raiz ? visiveis.filter((m) => m === raiz || noFio(m)) : [];
    const respostasNoFio = fio.length - 1;
    const naoLidasNoCanal = mensagens.filter((m) => m.de.id !== 'voce' && !mesa.lidas.has(m.id)).length;
    const digitando = mensagens.find((m) => m.id === mesa.digitandoId) ?? null;
    const digitandoNoFio = digitando !== null && raiz !== null && noFio(digitando);
    const fixada = raiz;

    const listaRef = useRef<HTMLDivElement>(null);
    const fioRef = useRef<HTMLDivElement>(null);
    const total = visiveis.length;
    useEffect(() => {
        rolarParaOFim(listaRef.current, mesa.reduzir);
        rolarParaOFim(fioRef.current, mesa.reduzir);
    }, [total, mesa.digitandoId, mesa.reduzir]);

    useEffect(() => setVendo(canal), [canal]);

    const ambiente = CANAIS_DE_AMBIENTE.find((c) => c.id === vendo) ?? null;

    return (
        <div className="c26-app" data-sem-fio={raiz ? undefined : ''} aria-label={`${APP_DE_CHAT}, chat de equipe da ${EMPRESA}`} role="region">
            <header className="c26-app-topo">
                <span className="c26-marca-app" aria-hidden="true">
                    <i />
                    {APP_DE_CHAT}
                </span>
                <span className="c26-app-empresa">{EMPRESA}</span>
                <span className="c26-app-hora">sex · {hora}</span>
                <span className="c26-app-eu">
                    <Avatar id="voce" nome={mesa.nomeDoJogador} cor="#FFB23E" tamanho={28} estado="plantao" />
                    <span>
                        {mesa.nomeDoJogador}
                        <small>de plantão</small>
                    </span>
                </span>
            </header>

            <nav className="c26-lateral" aria-label="Canais do Mutirão">
                <h3>canais</h3>
                <ul>
                    <li>
                        <button type="button" className="c26-item" aria-current={vendo === canal ? 'page' : undefined} onClick={() => setVendo(canal)} data-nao-lido={naoLidasNoCanal > 0 ? '' : undefined}>
                            <span className="c26-cerquilha" aria-hidden="true">#</span>
                            <span className="c26-item-nome">{canal}</span>
                            {naoLidasNoCanal > 0 && (
                                <span className="c26-contagem">
                                    {naoLidasNoCanal}
                                    <span className="visualmente-oculto"> não lidas</span>
                                </span>
                            )}
                        </button>
                    </li>
                    {CANAIS_DE_AMBIENTE.map((c) => (
                        <li key={c.id}>
                            <button type="button" className="c26-item" aria-current={vendo === c.id ? 'page' : undefined} onClick={() => setVendo(c.id)}>
                                <span className="c26-cerquilha" aria-hidden="true">#</span>
                                <span className="c26-item-nome">{c.nome}</span>
                            </button>
                        </li>
                    ))}
                </ul>
                <h3>pessoas</h3>
                <ul className="c26-pessoas">
                    {PESSOAS.map((p) => (
                        <li key={p.id}>
                            <Avatar id={p.id} nome={p.nome} cor={p.cor} tamanho={24} />
                            <span>
                                {p.nome}
                                <EstadoEscrito id={p.id} />
                            </span>
                        </li>
                    ))}
                </ul>
            </nav>

            {ambiente ? (
                <section className="c26-canal" aria-label={`Canal ${ambiente.nome}`}>
                    <header className="c26-canal-topo">
                        <h2>
                            <span className="c26-cerquilha" aria-hidden="true">#</span>
                            {ambiente.nome}
                        </h2>
                        <p>{ambiente.topico}</p>
                    </header>
                    <div className="c26-rolagem">
                        <ol className="c26-lista c26-lista-ambiente">
                            {ambiente.mensagens.map((a, i) => (
                                <li key={i} className="c26-msg">
                                    <div className="c26-msg-lado">
                                        <Avatar id={a.de} nome={a.de} cor="#596072" estado={null} />
                                    </div>
                                    <div className="c26-msg-conteudo">
                                        <div className="c26-msg-cabeca">
                                            <strong className="c26-msg-nome">{a.de}</strong>
                                            <time className="c26-msg-hora">{a.hora}</time>
                                        </div>
                                        <p className="c26-msg-corpo c26-msg-corpo-fixo">{a.texto}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </div>
                    <footer className="c26-canal-pe">
                        <button type="button" className="c26-botao c26-botao-vazado" onClick={() => setVendo(canal)}>
                            Voltar para #{canal}
                            {naoLidasNoCanal > 0 && ` (${naoLidasNoCanal} novas)`}
                        </button>
                    </footer>
                </section>
            ) : (
                <section className="c26-canal" aria-label={`Canal ${canal}`}>
                    <header className="c26-canal-topo">
                        <h2>
                            <span className="c26-cerquilha" aria-hidden="true">#</span>
                            {canal}
                        </h2>
                        <p>{canal === 'incidentes' ? 'INC-2291 · login fora do ar · cliente apresenta às 18:00' : `time de produto da ${EMPRESA}`}</p>
                    </header>
                    {fixada && (
                        <button type="button" className="c26-fixada" onClick={() => mesa.abrir(fixada.id)}>
                            <Alfinete />
                            <span className="c26-fixada-rotulo">fixada</span>
                            <span className="c26-fixada-texto">
                                <strong>{(fixada.de as Remetente).nome}:</strong> {fixada.pedido ?? previa(fixada.corpo, mesa.nomeDoJogador, 80)}
                            </span>
                        </button>
                    )}
                    <div className="c26-rolagem" ref={listaRef}>
                        {doCanal.length === 0 && !digitando ? (
                            <p className="c26-vazio">Nada novo em #{canal}. Quando chegar uma demanda, ela aparece aqui.</p>
                        ) : (
                            <Lista mensagens={doCanal} mesa={mesa} />
                        )}
                        {raiz && respostasNoFio > 0 && (
                            <p className="c26-resumo-fio">
                                {respostasNoFio} {respostasNoFio === 1 ? 'resposta' : 'respostas'} no fio de {(raiz.de as Remetente).nome} →
                            </p>
                        )}
                    </div>
                    <footer className="c26-canal-pe" aria-live="polite">
                        {digitando && !digitandoNoFio ? <Digitando nome={remetente(digitando)?.nome ?? mesa.nomeDoJogador} reduzir={mesa.reduzir} /> : <span className="c26-pe-quieto">#{canal} · {mensagens.length} mensagens</span>}
                    </footer>
                </section>
            )}

            {raiz && <section className="c26-fio" aria-label="Fio da demanda">
                <header className="c26-canal-topo">
                    <h2>Fio</h2>
                    <p>{raiz.assunto ?? previa(raiz.corpo, mesa.nomeDoJogador, 40)}</p>
                </header>
                <div className="c26-rolagem" ref={fioRef}>
                    <Lista mensagens={fio} mesa={mesa} noFioDaRaiz />
                    {deFora.filter((m) => m.id !== mesa.digitandoId).map((m) => (
                        <button key={m.id} type="button" className="c26-de-fora" data-nova={!mesa.lidas.has(m.id) ? '' : undefined} onClick={() => mesa.abrir(m.id)}>
                            <span className="c26-selo-etapa">etapa {m.etapa} de 3</span>
                            <span>
                                <strong>{remetente(m)?.nome}</strong> {m.canal === 'celular' ? 'mandou no celular' : m.canal === 'email' ? 'mandou por e-mail' : 'mandou por fora'} · {m.hora}
                            </span>
                        </button>
                    ))}
                    {fio.length === 1 && !digitandoNoFio && <p className="c26-vazio">As etapas da demanda chegam aqui, uma por vez.</p>}
                </div>
                <footer className="c26-canal-pe" aria-live="polite">
                    {digitandoNoFio && digitando ? <Digitando nome={remetente(digitando)?.nome ?? ''} reduzir={mesa.reduzir} /> : <span className="c26-pe-quieto">{respostasNoFio > 0 ? `${respostasNoFio} no fio` : 'fio vazio'}</span>}
                </footer>
            </section>}
        </div>
    );
}
