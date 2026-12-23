import { useEffect, useRef } from 'react';

import type { MensagemDeTarefa } from '../tipos';
import type { Mesa } from './mesa';
import { doJogador, horaCurta, remetente, selo } from './modelo';
import Respostas from './Respostas';
import { Corpo, resumo } from './texto';

/**
 * O celular deitado na mesa. Tela apagada com o relógio; uma mensagem nova acende a tela com o aviso; abrir
 * mostra a conversa em balões. Só cabe conversa curta, como na época.
 */
export default function Celular({ mensagens, mesa, hora, vibrando }: { mensagens: MensagemDeTarefa[]; mesa: Mesa; hora: string; vibrando: boolean }) {
    const recebidas = mensagens.filter((m) => !doJogador(m.de));
    const novas = recebidas.filter((m) => selo(m, mesa.lidas) === 'novo' && m.id !== mesa.digitandoId);
    const aberto = mensagens.some((m) => m.id === mesa.ativaId);
    const contato = recebidas.length ? remetente(recebidas.at(-1)!.de) : null;
    const ativa = recebidas.find((m) => m.id === mesa.ativaId) ?? null;
    const digitando = recebidas.find((m) => m.id === mesa.digitandoId) ?? null;
    const conversa = useRef<HTMLOListElement>(null);
    useEffect(() => {
        if (conversa.current) conversa.current.scrollTop = conversa.current.scrollHeight;
    }, [aberto, mensagens.length, digitando]);

    return (
        <div className="c15-celular" data-vibrando={vibrando || undefined} data-aceso={aberto || novas.length > 0 || digitando ? '' : undefined}>
            <span className="c15-celular-camera" aria-hidden="true" />
            <div className="c15-celular-tela">
                <p className="c15-celular-status" aria-hidden="true">
                    <span>{hora}</span>
                    <span className="c15-bateria">
                        <i />
                    </span>
                </p>
                {aberto && contato ? (
                    <section className="c15-celular-conversa" aria-label={`Conversa com ${contato.nome} no celular`}>
                        <header>
                            <span className="c15-celular-volta" aria-hidden="true">
                                ‹
                            </span>
                            <strong>{contato.nome}</strong>
                        </header>
                        <ol ref={conversa}>
                            {mensagens.map((m) =>
                                m.id === mesa.digitandoId ? null : (
                                    <li
                                        key={m.id}
                                        className={doJogador(m.de) ? 'c15-balao c15-balao-seu' : 'c15-balao'}
                                        data-ativa={m.id === mesa.ativaId || undefined}
                                        data-chegada={mesa.chegadaDe(m.id) ?? undefined}
                                        aria-label={doJogador(m.de) ? 'Você' : `${remetente(m.de)?.nome}, ${horaCurta(m.hora)}`}
                                    >
                                        <Corpo texto={m.corpo} nome={mesa.nome} />
                                        <span className="c15-balao-hora">{horaCurta(m.hora)}</span>
                                    </li>
                                ),
                            )}
                            {digitando && (
                                <li className="c15-balao c15-balao-digitando" aria-label={`${remetente(digitando.de)?.nome} está digitando`}>
                                    <span className="c15-pontinhos" aria-hidden="true">
                                        <i />
                                        <i />
                                        <i />
                                    </span>
                                </li>
                            )}
                        </ol>
                        {ativa && mesa.responder && (
                            <Respostas mensagem={ativa} respostaId={mesa.respostaDe(ativa)} rotulo="Responder" onResponder={(rid) => mesa.responder!(ativa, rid)} />
                        )}
                    </section>
                ) : (
                    <div className="c15-celular-bloqueio">
                        <p className="c15-celular-relogio" aria-hidden="true">
                            {hora}
                        </p>
                        {novas.length > 0 ? (
                            <ul className="c15-celular-avisos" aria-label="Avisos do celular">
                                {novas.slice(-2).map((m) => (
                                    <li key={m.id}>
                                        <button
                                            type="button"
                                            className="c15-celular-aviso"
                                            onClick={() => mesa.abrir(m.id)}
                                            aria-label={`Mensagem de ${remetente(m.de)?.nome} no celular, ${horaCurta(m.hora)}: abrir`}
                                        >
                                            <span className="c15-celular-aviso-de">
                                                {remetente(m.de)?.nome}
                                                <span>{horaCurta(m.hora)}</span>
                                            </span>
                                            <span className="c15-celular-aviso-texto">{resumo(m.corpo, 64)}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        ) : recebidas.length > 0 ? (
                            <button type="button" className="c15-celular-desbloquear" onClick={() => mesa.abrir(recebidas.at(-1)!.id)}>
                                Ver conversa com {contato?.nome}
                            </button>
                        ) : (
                            <p className="c15-celular-nada">Nenhuma mensagem</p>
                        )}
                    </div>
                )}
            </div>
            <span className="c15-celular-botao" aria-hidden="true" />
        </div>
    );
}
