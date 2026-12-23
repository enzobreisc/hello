import { useEffect, useRef } from 'react';

import type { MensagemDeTarefa } from '../tipos';
import { Anexos } from './Anexos';
import type { Mesa } from './mesa';
import { type Superficie, canalDoChat, diaDaConversa, doJogador, horaCurta, inicial, remetente, selo, superficieDa } from './modelo';
import Respostas from './Respostas';
import { Corpo, resumo } from './texto';

/** Avatar quadrado, cor chapada e inicial: o retrato padrão de quem não subiu foto. */
export function Avatar({ nome, cor, tamanho = 'normal' }: { nome: string; cor: string; tamanho?: 'normal' | 'pequeno' }) {
    return (
        <span className={`c15-avatar c15-avatar-${tamanho}`} style={{ backgroundColor: cor }} aria-hidden="true">
            {inicial(nome)}
        </span>
    );
}

const COR_DO_JOGADOR = '#FFD84A';

/** O chat do time (Prosa): a barra escura de canais à esquerda e a conversa do canal da tarefa. */
export default function Prosa({ mensagens, todas, mesa }: { mensagens: MensagemDeTarefa[]; todas: MensagemDeTarefa[]; mesa: Mesa }) {
    const canal = canalDoChat(todas);
    const dia = diaDaConversa(todas);
    const naoLidas = mensagens.filter((m) => selo(m, mesa.lidas) === 'novo').length;
    const primeiraNova = mensagens.find((m) => selo(m, mesa.lidas) === 'novo' && m.id !== mesa.digitandoId)?.id;
    const ativa = mensagens.find((m) => m.id === mesa.ativaId && !doJogador(m.de)) ?? null;
    const digitando = mensagens.find((m) => m.id === mesa.digitandoId) ?? null;
    const quemDigita = digitando ? remetente(digitando.de) : null;
    const lista = useRef<HTMLOListElement>(null);
    const visiveis = mensagens.filter((m) => m.id !== mesa.digitandoId).length;

    // Como em todo chat: chegou mensagem, a conversa desce até ela; abrir uma mensagem leva a lista até ela.
    useEffect(() => {
        const ol = lista.current;
        if (!ol) return;
        const alvo = mesa.ativaId ? ol.querySelector<HTMLElement>('[data-ativa]') : null;
        if (alvo?.scrollIntoView) alvo.scrollIntoView({ block: 'nearest' });
        else ol.scrollTop = ol.scrollHeight;
    }, [visiveis, mesa.ativaId]);

    return (
        <div className="c15-prosa">
            <div className="c15-prosa-lado" aria-hidden="true">
                <p className="c15-prosa-time">Mão na Roda</p>
                <p className="c15-prosa-eu">
                    <span className="c15-bolinha" /> {mesa.nome}
                </p>
                <p className="c15-prosa-secao">Canais</p>
                <ul>
                    <li># geral</li>
                    <li># front</li>
                    <li className="c15-prosa-atual">
                        # {canal.nome}
                        {naoLidas > 0 && <span className="c15-contador">{naoLidas}</span>}
                    </li>
                    <li># cafe</li>
                </ul>
                <p className="c15-prosa-secao">Diretas</p>
                <ul>
                    <li>
                        <span className="c15-bolinha" /> Bia
                    </li>
                    <li>
                        <span className="c15-bolinha c15-bolinha-fora" /> Seu Armando
                    </li>
                    <li>
                        <span className="c15-bolinha" /> hello <span className="c15-etiqueta-bot">bot</span>
                    </li>
                </ul>
            </div>

            <section className="c15-prosa-canal" aria-label={`Canal #${canal.nome}`}>
                <header className="c15-prosa-topo">
                    <h2># {canal.nome}</h2>
                    <p>{canal.topico}</p>
                </header>
                <ol className="c15-prosa-lista" ref={lista}>
                    {dia && (
                        <li className="c15-dia" aria-hidden="true">
                            <span>{dia}</span>
                        </li>
                    )}
                    {mensagens.length === 0 && <li className="c15-vazio">Ninguém escreveu em #{canal.nome} hoje.</li>}
                    {mensagens.map((m) =>
                        m.id === mesa.digitandoId ? null : (
                            <MensagemDoChat key={m.id} m={m} mesa={mesa} novaLinha={m.id === primeiraNova} superficie={superficieDa(m)} />
                        ),
                    )}
                </ol>
                <p className="c15-digitando" aria-live="polite">
                    {quemDigita ? (
                        <>
                            <span className="c15-pontinhos" aria-hidden="true">
                                <i />
                                <i />
                                <i />
                            </span>
                            {quemDigita.nome} está digitando…
                        </>
                    ) : null}
                </p>
                <div className="c15-prosa-caixa">
                    {ativa && mesa.responder ? (
                        <Respostas
                            mensagem={ativa}
                            respostaId={mesa.respostaDe(ativa)}
                            rotulo={`Responder a ${remetente(ativa.de)?.nome ?? ''}`}
                            onResponder={(rid) => mesa.responder!(ativa, rid)}
                        />
                    ) : (
                        <p className="c15-prosa-campo" aria-hidden="true">
                            Mensagem para #{canal.nome}
                        </p>
                    )}
                </div>
            </section>
        </div>
    );
}

function MensagemDoChat({ m, mesa, novaLinha, superficie }: { m: MensagemDeTarefa; mesa: Mesa; novaLinha: boolean; superficie: Superficie }) {
    const r = remetente(m.de);
    const s = selo(m, mesa.lidas);
    const nome = r?.nome ?? m.de.nome;
    const ativa = m.id === mesa.ativaId;
    const chegada = mesa.chegadaDe(m.id);
    const urgente = m.urgencia === 'alta' || m.tipo === 'urgencia';
    return (
        <li className="c15-msg-lugar" data-superficie={superficie}>
            {novaLinha && (
                <p className="c15-novas" aria-hidden="true">
                    <span>novas</span>
                </p>
            )}
            <article
                className="c15-msg"
                data-selo={s}
                data-ativa={ativa || undefined}
                data-chegada={chegada ?? undefined}
                aria-label={doJogador(m.de) ? 'Sua mensagem' : `Mensagem de ${nome}`}
                onClick={() => !doJogador(m.de) && mesa.abrir(m.id)}
            >
                {doJogador(m.de) ? <Avatar nome={mesa.nome} cor={COR_DO_JOGADOR} /> : <Avatar nome={nome} cor={r?.cor ?? '#A4AAB6'} />}
                <div className="c15-msg-miolo">
                    <h3 className="c15-msg-cabeca">
                        {doJogador(m.de) ? (
                            <span className="c15-msg-nome">{mesa.nome}</span>
                        ) : (
                            <button
                                type="button"
                                className="c15-msg-abrir"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    mesa.abrir(m.id);
                                }}
                                aria-current={ativa ? 'true' : undefined}
                                aria-label={`${nome}, ${r?.papel}, ${horaCurta(m.hora)}${s === 'novo' ? ', não lida' : ', lida'}${urgente ? ', urgente' : ''}: ${resumo(m.corpo, 60)}`}
                            >
                                <span className="c15-msg-nome">{nome}</span>
                                {r?.id === 'hello' && <span className="c15-etiqueta-bot">bot</span>}
                            </button>
                        )}
                        <span className="c15-msg-hora">{horaCurta(m.hora)}</span>
                        {urgente && <span className="c15-marca c15-marca-urgente">urgente</span>}
                    </h3>
                    <div className="c15-msg-texto">
                        <Corpo texto={m.corpo} nome={mesa.nome} />
                    </div>
                    {m.anexos?.length ? <Anexos anexos={m.anexos} /> : null}
                </div>
            </article>
        </li>
    );
}
