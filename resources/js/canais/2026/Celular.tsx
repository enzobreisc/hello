import { useEffect, useRef } from 'react';

import type { MensagemDeTarefa } from '../tipos';
import { ListaDeAnexos } from './Anexos';
import type { Mesa } from './contexto';
import { OndaDoAudio } from './desenhos';
import { APP_DO_CELULAR } from './elenco';
import { Avatar, RespostasRapidas } from './pecas';
import { audioDe, remetente } from './superficie';
import { Corpo, previa } from './texto';

interface Props {
    mensagens: MensagemDeTarefa[];
    mesa: Mesa;
    hora: string;
    aberto: boolean;
    vibrando: boolean;
    onAbrirCelular(aberto: boolean): void;
}

/**
 * O celular de plantão, deitado na mesa. Bloqueado, mostra as notificações (Recado);
 * aberto, a conversa curta, com áudio que chega transcrito. Moldura própria, nada de aparelho real.
 */
export default function Celular({ mensagens, mesa, hora, aberto, vibrando, onAbrirCelular }: Props) {
    const visiveis = mensagens.filter((m) => m.id !== mesa.digitandoId);
    const digitando = mensagens.find((m) => m.id === mesa.digitandoId) ?? null;
    const naoLidas = visiveis.filter((m) => m.de.id !== 'voce' && !mesa.lidas.has(m.id));
    const contato = visiveis.map(remetente).find((r) => r !== null) ?? (digitando ? remetente(digitando) : null);
    const rolagem = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = rolagem.current;
        if (el && typeof el.scrollTo === 'function') el.scrollTo({ top: el.scrollHeight, behavior: mesa.reduzir ? 'auto' : 'smooth' });
    }, [visiveis.length, aberto, mesa.reduzir, digitando]);

    return (
        <section className="c26-celular" data-vibrando={vibrando ? '' : undefined} data-reduzir={mesa.reduzir ? '' : undefined} aria-label={`Celular${naoLidas.length ? `, ${naoLidas.length} ${naoLidas.length === 1 ? 'notificação' : 'notificações'}` : ''}`}>
            <div className="c26-celular-tela">
                <div className="c26-celular-status" aria-hidden="true">
                    <span>{hora}</span>
                    <span className="c26-celular-camera" />
                    <span className="c26-celular-sinais">
                        <i />
                        <i />
                        <i />
                        <b>38%</b>
                    </span>
                </div>

                {!aberto ? (
                    <div className="c26-bloqueio">
                        <p className="c26-bloqueio-hora">{hora}</p>
                        <p className="c26-bloqueio-dia">sexta, 18 de dezembro</p>
                        {visiveis.length === 0 && !digitando ? (
                            <p className="c26-bloqueio-nada">Nada no plantão. Por enquanto.</p>
                        ) : (
                            <ul className="c26-notificacoes" aria-label="Notificações">
                                {[...visiveis].reverse().map((m) => {
                                    const r = remetente(m);
                                    if (!r) return null;
                                    return (
                                        <li key={m.id} data-chegando={mesa.chegandoId === m.id ? '' : undefined}>
                                            <button
                                                type="button"
                                                className="c26-notificacao"
                                                data-nova={!mesa.lidas.has(m.id) ? '' : undefined}
                                                onClick={() => {
                                                    onAbrirCelular(true);
                                                    mesa.abrir(m.id);
                                                }}
                                            >
                                                <span className="c26-notificacao-app">
                                                    {APP_DO_CELULAR} · {m.hora}
                                                </span>
                                                <strong>{r.nome}</strong>
                                                <span>{audioDe(m) ? `Áudio (${audioDe(m)?.tamanho}): ` : ''}{previa(m.corpo, mesa.nomeDoJogador, 70)}</span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                        {visiveis.length > 0 && (
                            <button type="button" className="c26-celular-abrir" onClick={() => onAbrirCelular(true)}>
                                Abrir o {APP_DO_CELULAR}
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="c26-recado">
                        <header className="c26-recado-topo">
                            <button type="button" className="c26-recado-voltar" onClick={() => onAbrirCelular(false)} aria-label="Bloquear o celular">
                                ‹
                            </button>
                            {contato && <Avatar id={contato.id} nome={contato.nome} cor={contato.cor} tamanho={30} />}
                            <span>
                                <strong>{contato?.nome ?? APP_DO_CELULAR}</strong>
                                <small>{contato?.papel ?? 'sem conversa'}</small>
                            </span>
                        </header>
                        <div className="c26-recado-rolagem" ref={rolagem}>
                            <ol className="c26-baloes">
                                {visiveis.map((m) => {
                                    const eu = m.de.id === 'voce';
                                    const audio = audioDe(m);
                                    const respondida = mesa.respostaDe(m.id) !== null;
                                    return (
                                        <li key={m.id} className="c26-balao" data-eu={eu ? '' : undefined} data-ativa={mesa.ativaId === m.id ? '' : undefined} data-chegando={mesa.chegandoId === m.id ? '' : undefined}>
                                            {audio ? (
                                                <button type="button" className="c26-balao-corpo c26-audio" onClick={() => mesa.abrir(m.id)}>
                                                    <span className="c26-audio-linha">
                                                        <span className="c26-audio-icone" aria-hidden="true" />
                                                        <OndaDoAudio />
                                                        <span className="c26-audio-tempo">{audio.tamanho}</span>
                                                    </span>
                                                    <span className="c26-transcricao-rotulo">transcrição</span>
                                                    <span className="c26-transcricao">
                                                        <Corpo texto={m.corpo} nomeDoJogador={mesa.nomeDoJogador} />
                                                    </span>
                                                </button>
                                            ) : (
                                                <button type="button" className="c26-balao-corpo" onClick={() => mesa.abrir(m.id)}>
                                                    <Corpo texto={m.corpo} nomeDoJogador={mesa.nomeDoJogador} />
                                                </button>
                                            )}
                                            {(m.anexos ?? []).filter((a) => a !== audio).length > 0 && <ListaDeAnexos anexos={(m.anexos ?? []).filter((a) => a !== audio)} onAbrir={(i, b) => mesa.abrirAnexo(m, (m.anexos ?? []).indexOf((m.anexos ?? []).filter((a) => a !== audio)[i]), b)} />}
                                            <time className="c26-balao-hora">{m.hora}</time>
                                            {!eu && !respondida && <RespostasRapidas mensagem={m} variante="celular" onResponder={(rid) => mesa.responder(m, rid)} />}
                                        </li>
                                    );
                                })}
                                {digitando && (
                                    <li className="c26-balao c26-balao-digitando" aria-label={`${remetente(digitando)?.nome ?? ''} está gravando um áudio`}>
                                        <span className="c26-pontinhos" data-reduzir={mesa.reduzir ? '' : undefined} aria-hidden="true">
                                            <i />
                                            <i />
                                            <i />
                                        </span>
                                    </li>
                                )}
                            </ol>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
