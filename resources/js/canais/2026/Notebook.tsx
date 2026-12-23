import { useState } from 'react';

import type { MensagemDeTarefa, Remetente } from '../tipos';
import { ListaDeAnexos } from './Anexos';
import type { Mesa } from './contexto';
import { APP_DE_ALERTA, APP_DE_EMAIL, EMPRESA } from './elenco';
import { RespostasRapidas } from './pecas';
import { superficieDe } from './superficie';
import { Corpo, previa } from './texto';

const GRAVIDADE: Record<NonNullable<MensagemDeTarefa['urgencia']>, string> = {
    alta: 'gravidade alta',
    normal: 'gravidade média',
    baixa: 'gravidade baixa',
};

function CartaoDeIncidente({ m, mesa }: { m: MensagemDeTarefa; mesa: Mesa }) {
    const resposta = mesa.respostaDe(m.id);
    const reconhecido = resposta !== null;
    const textoDaResposta = m.respostas?.find((r) => r.id === resposta)?.texto;
    // Sem assunto, a primeira linha do corpo é o título (é assim que o painel escreve: "**LOGIN NO AR** · ...").
    const [primeira, ...demais] = m.corpo.split('\n');
    const cabeca = m.assunto ?? previa(primeira, mesa.nomeDoJogador, 120);
    const corpo = m.assunto ? m.corpo : demais.join('\n');
    // Com assunto: "INC-2291 · Login fora" vira código + título. Sem assunto: "LOGIN NO AR · 100% ok" vira título + detalhe.
    const partes = cabeca.split(' · ');
    const codigo = m.assunto && partes.length > 1 ? partes[0] : null;
    const titulo = m.assunto ? (codigo ? partes.slice(1).join(' · ') : cabeca) : partes[0];
    const detalhe = m.assunto ? null : partes.slice(1).join(' · ');
    const resolvido = m.tipo === 'resposta' || m.tipo === 'elogio';
    return (
        <article
            className="c26-incidente"
            data-urgencia={m.urgencia ?? 'normal'}
            data-reconhecido={reconhecido ? '' : undefined}
            data-resolvido={resolvido ? '' : undefined}
            data-ativa={mesa.ativaId === m.id ? '' : undefined}
            data-chegando={mesa.chegandoId === m.id ? '' : undefined}
            aria-labelledby={`inc-${m.id}`}
        >
            <header className="c26-incidente-faixa">
                <span className="c26-incidente-pulso" aria-hidden="true" />
                <span>{resolvido ? 'resolvido' : reconhecido ? 'reconhecido' : 'disparado'}</span>
                {!resolvido && <span className="c26-incidente-grav">{GRAVIDADE[m.urgencia ?? 'normal']}</span>}
                <time>{resolvido ? 'às' : 'desde'} {m.hora}</time>
            </header>
            <div className="c26-incidente-corpo">
                {codigo && <p className="c26-incidente-codigo">{codigo}</p>}
                <h3 id={`inc-${m.id}`}>
                    <button type="button" className="c26-titulo-botao" onClick={() => mesa.abrir(m.id)}>
                        {titulo}
                    </button>
                </h3>
                {detalhe && <p className="c26-incidente-detalhe">{detalhe}</p>}
                {corpo.trim() && (
                    <p className="c26-incidente-texto">
                        <Corpo texto={corpo} nomeDoJogador={mesa.nomeDoJogador} />
                    </p>
                )}
                <ListaDeAnexos anexos={m.anexos ?? []} onAbrir={(i, b) => mesa.abrirAnexo(m, i, b)} />
                {reconhecido ? (
                    <p className="c26-incidente-feito">
                        {textoDaResposta}: feito por {mesa.nomeDoJogador}.
                    </p>
                ) : (
                    <RespostasRapidas mensagem={m} variante="cartao" onResponder={(rid) => mesa.responder(m, rid)} />
                )}
            </div>
        </article>
    );
}

function Email({ m, mesa }: { m: MensagemDeTarefa; mesa: Mesa }) {
    const [inteiro, setInteiro] = useState(false);
    const r = m.de.id === 'voce' ? null : (m.de as Remetente);
    const respondida = mesa.respostaDe(m.id) !== null;
    const textoDaResposta = m.respostas?.find((x) => x.id === mesa.respostaDe(m.id))?.texto;
    return (
        <article
            className="c26-email"
            data-nova={!mesa.lidas.has(m.id) ? '' : undefined}
            data-ativa={mesa.ativaId === m.id ? '' : undefined}
            data-chegando={mesa.chegandoId === m.id ? '' : undefined}
            aria-labelledby={`email-${m.id}`}
        >
            <header className="c26-email-topo">
                <span className="c26-email-de">
                    <strong>{r?.nome ?? mesa.nomeDoJogador}</strong> <span>{r?.papel}</span>
                </span>
                <time>{m.hora}</time>
            </header>
            <h3 id={`email-${m.id}`}>
                <button type="button" className="c26-titulo-botao" onClick={() => mesa.abrir(m.id)}>
                    {m.assunto ?? '(sem assunto)'}
                </button>
            </h3>
            <p className="c26-email-para">
                para {mesa.nomeDoJogador}, Tânia · cópia: time@vintem.com.br
            </p>
            {m.pedido && (
                <div className="c26-resumo">
                    <span className="c26-resumo-rotulo">resumo</span>
                    <p>{m.pedido}</p>
                </div>
            )}
            {inteiro && (
                <div className="c26-email-inteiro">
                    <Corpo texto={m.corpo} nomeDoJogador={mesa.nomeDoJogador} />
                </div>
            )}
            <div className="c26-email-acoes">
                <button type="button" className="c26-botao c26-botao-vazado" aria-expanded={inteiro} onClick={() => { setInteiro(!inteiro); if (!inteiro) mesa.abrir(m.id); }}>
                    {inteiro ? 'Ver só o resumo' : 'Ler o e-mail inteiro'}
                </button>
            </div>
            <ListaDeAnexos anexos={m.anexos ?? []} onAbrir={(i, b) => mesa.abrirAnexo(m, i, b)} />
            {respondida ? <p className="c26-incidente-feito">Você: {textoDaResposta}</p> : <RespostasRapidas mensagem={m} variante="cartao" onResponder={(rid) => mesa.responder(m, rid)} />}
        </article>
    );
}

/** O notebook, à esquerda do monitor: o painel de alertas em cima e o Correio embaixo. */
export default function Notebook({ mensagens, mesa }: { mensagens: MensagemDeTarefa[]; mesa: Mesa }) {
    const visiveis = mensagens.filter((m) => m.id !== mesa.digitandoId);
    const alertas = visiveis.filter((m) => superficieDe(m) === 'incidente');
    const emails = visiveis.filter((m) => superficieDe(m) === 'email');
    return (
        <section className="c26-notebook" aria-label="Notebook: alertas e e-mail">
            <div className="c26-notebook-tela">
                <header className="c26-notebook-topo">
                    <strong>notebook do plantão</strong>
                    <span>{EMPRESA}</span>
                </header>
                <div className="c26-notebook-rolagem">
                    <h2 className="c26-notebook-secao">{APP_DE_ALERTA}</h2>
                    {alertas.length === 0 ? (
                        <div className="c26-calmo">
                            <span className="c26-calmo-ponto" aria-hidden="true" />
                            <p>
                                <strong>Nenhum alerta com você.</strong> Quando o {APP_DE_ALERTA} disparar um incidente para o plantão, o cartão aparece aqui.
                            </p>
                        </div>
                    ) : (
                        alertas.map((m) => <CartaoDeIncidente key={m.id} m={m} mesa={mesa} />)
                    )}
                    <h2 className="c26-notebook-secao">{APP_DE_EMAIL}</h2>
                    {emails.length === 0 ? <p className="c26-notebook-nada">Caixa de entrada lida. Nenhum e-mail esperando resposta.</p> : emails.map((m) => <Email key={m.id} m={m} mesa={mesa} />)}
                </div>
            </div>
            <div className="c26-notebook-base" aria-hidden="true" />
        </section>
    );
}
