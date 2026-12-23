import type { MensagemDeTarefa } from '../tipos';
import { Anexos } from './Anexos';
import type { Mesa } from './mesa';
import { doJogador, horaCurta, remetente, selo } from './modelo';
import { Avatar } from './Prosa';
import Respostas from './Respostas';
import { Corpo, resumo } from './texto';

/** O e-mail (Caixa): a lista de mensagens à esquerda e a leitura à direita. */
export default function Caixa({ mensagens, mesa }: { mensagens: MensagemDeTarefa[]; mesa: Mesa }) {
    const recebidas = mensagens.filter((m) => !doJogador(m.de));
    const lista = [...recebidas].reverse();
    const aberta = recebidas.find((m) => m.id === mesa.ativaId) ?? null;
    const naoLidas = recebidas.filter((m) => selo(m, mesa.lidas) === 'novo').length;

    return (
        <div className="c15-caixa">
            <nav className="c15-caixa-lista" aria-label="Caixa de entrada">
                <h2>
                    Entrada <span>{naoLidas > 0 ? `${naoLidas} ${naoLidas === 1 ? 'nova' : 'novas'}` : 'tudo lido'}</span>
                </h2>
                {lista.length === 0 ? (
                    <p className="c15-vazio">Nenhum e-mail sobre esta tarefa.</p>
                ) : (
                    <ol>
                        {lista.map((m) => {
                            const r = remetente(m.de);
                            const s = selo(m, mesa.lidas);
                            const urgente = m.urgencia === 'alta' || m.tipo === 'urgencia';
                            return (
                                <li key={m.id} data-selo={s} data-chegada={mesa.chegadaDe(m.id) ?? undefined}>
                                    <button
                                        type="button"
                                        onClick={() => mesa.abrir(m.id)}
                                        aria-current={m.id === mesa.ativaId ? 'true' : undefined}
                                        aria-label={`E-mail de ${r?.nome}: ${m.assunto ?? resumo(m.corpo, 50)}, ${horaCurta(m.hora)}${s === 'novo' ? ', não lido' : ', lido'}${urgente ? ', urgente' : ''}`}
                                    >
                                        <span className="c15-caixa-de">
                                            {r?.nome}
                                            <span className="c15-caixa-hora">{horaCurta(m.hora)}</span>
                                        </span>
                                        <span className="c15-caixa-assunto">{m.assunto ?? resumo(m.corpo, 40)}</span>
                                        <span className="c15-caixa-previa">{resumo(m.corpo, 70)}</span>
                                        {(urgente || m.anexos?.length) && (
                                            <span className="c15-caixa-marcas">
                                                {urgente && <span className="c15-marca c15-marca-urgente">urgente</span>}
                                                {m.anexos?.length ? <span className="c15-marca">{m.anexos.length === 1 ? '1 anexo' : `${m.anexos.length} anexos`}</span> : null}
                                            </span>
                                        )}
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </nav>

            <div className="c15-caixa-leitura">
                {aberta ? (
                    <EmailAberto key={aberta.id} m={aberta} mesa={mesa} />
                ) : (
                    <p className="c15-nada-aberto">{recebidas.length ? 'Escolha um e-mail na lista para ler.' : 'Caixa vazia. Respira.'}</p>
                )}
            </div>
        </div>
    );
}

function EmailAberto({ m, mesa }: { m: MensagemDeTarefa; mesa: Mesa }) {
    const r = remetente(m.de)!;
    return (
        <article className="c15-email" aria-label={`E-mail de ${r.nome}: ${m.assunto ?? ''}`} data-chegada={mesa.chegadaDe(m.id) ?? undefined}>
            <h2 className="c15-email-assunto">{m.assunto ?? resumo(m.corpo, 60)}</h2>
            <div className="c15-email-cabeca">
                <Avatar nome={r.nome} cor={r.cor} />
                <dl>
                    <div>
                        <dt>De</dt>
                        <dd>
                            <strong>{r.nome}</strong> <span className="c15-suave">{r.papel}</span>
                        </dd>
                    </div>
                    <div>
                        <dt>Para</dt>
                        <dd>{mesa.nome}</dd>
                    </div>
                </dl>
                <span className="c15-email-hora">{m.hora}</span>
            </div>
            <div className="c15-email-corpo">
                <Corpo texto={m.corpo} nome={mesa.nome} />
            </div>
            {m.anexos?.length ? <Anexos anexos={m.anexos} /> : null}
            {mesa.responder && (
                <Respostas mensagem={m} respostaId={mesa.respostaDe(m)} rotulo="Responder rápido" onResponder={(rid) => mesa.responder!(m, rid)} />
            )}
        </article>
    );
}
