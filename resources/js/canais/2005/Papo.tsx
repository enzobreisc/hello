/**
 * Papo, o mensageiro instantâneo inventado de 2005: a janela de contatos (com status e frase de cada um) e a
 * janela da conversa aberta ("Marlene diz:"), com "está digitando…", emoticons de texto, arquivos enviados e o
 * botão "Chamar atenção", que sacode a janela.
 */
import { useEffect, useRef, type ReactNode } from 'react';

import type { Anexo, MensagemDeTarefa } from '../tipos';
import {
    apelido,
    chamaAtencao,
    conversasDoPapo,
    contatosDoPapo,
    ehDoJogador,
    fraseDe,
    NOME_DO_STATUS,
    statusDe,
    type Contato,
} from './conversa';
import { IconeAnexo, IconePapo, IconeStatus } from './icones';
import { Janela } from './Janela';
import { RespostasRapidas } from './RespostasRapidas';
import { CorpoDaMensagem, semCabecalhoDoPapo } from './texto';

/** Linha de sistema da conversa: "Você chamou a atenção de Gustavo." */
export interface Cutucada {
    id: string;
    contatoId: string;
    /** Mensagem depois da qual a linha aparece. */
    aposId: string | null;
}

interface PapoProps {
    mensagens: MensagemDeTarefa[];
    lidas: ReadonlySet<string>;
    contatoId: string | null;
    /** Mensagem que ainda está sendo "digitada": fica escondida, e a conversa mostra o aviso. */
    digitandoId: string | null;
    nomeDoJogador: string;
    ativa: 'contatos' | 'conversa' | null;
    efeitoConversa: string | null;
    respondidas: Readonly<Record<string, string>>;
    podeResponder: boolean;
    cutucadas: Cutucada[];
    onAtivar(qual: 'contatos' | 'conversa'): void;
    onAbrirContato(id: string): void;
    onChamarAtencao(contatoId: string): void;
    onResponder(mensagemId: string, respostaId: string): void;
    onAbrirAnexo(anexo: Anexo, origem: HTMLElement): void;
}

export function Papo(props: PapoProps) {
    const { mensagens, lidas, contatoId, digitandoId, nomeDoJogador } = props;
    const visiveis = mensagens.filter((m) => m.id !== digitandoId);
    const contatos = contatosDoPapo(mensagens);
    const conversas = conversasDoPapo(visiveis);
    const contato = contatos.find((c) => c.id === contatoId) ?? null;
    const naoLidasDe = (c: Contato) => (conversas.get(c.id) ?? []).filter((m) => !ehDoJogador(m) && !lidas.has(m.id)).length;
    const digitando = digitandoId ? mensagens.find((m) => m.id === digitandoId) : undefined;
    const quemDigita = digitando && !ehDoJogador(digitando) ? digitando.de.id : null;

    return (
        <div className="c5-papo">
            <Janela
                titulo="Papo"
                icone={<IconePapo />}
                ativa={props.ativa === 'contatos'}
                onAtivar={() => props.onAtivar('contatos')}
                rotulo="Papo, contatos"
                className="c5-janela--contatos"
            >
                <div className="c5-eu">
                    <IconeStatus status="disponivel" tamanho={16} />
                    <div className="c5-eu__texto">
                        <strong>{nomeDoJogador}</strong> <span className="c5-suave">(Disponível)</span>
                        <span className="c5-eu__frase">no banco da loja, não me chama</span>
                    </div>
                </div>
                <div className="c5-contatos__grupo" aria-hidden="true">
                    Trabalho ({contatos.length}/{contatos.length})
                </div>
                <ul className="c5-contatos" aria-label="Contatos">
                    {contatos.length === 0 && <li className="c5-lista__vazia">Ninguém do trabalho está conectado.</li>}
                    {contatos.map((c) => {
                        const status = c.id === quemDigita ? 'disponivel' : statusDe(c, visiveis);
                        const novas = naoLidasDe(c);
                        return (
                            <li key={c.id}>
                                <button
                                    type="button"
                                    className={`c5-contato${c.id === contatoId ? ' c5-contato--aberto' : ''}${novas ? ' c5-contato--nova' : ''}`}
                                    aria-current={c.id === contatoId ? 'true' : undefined}
                                    aria-label={`${c.nome}, ${NOME_DO_STATUS[status]}.${novas ? ` ${novas === 1 ? '1 mensagem nova' : `${novas} mensagens novas`}.` : ''} ${fraseDe(c)}`}
                                    onClick={() => props.onAbrirContato(c.id)}
                                >
                                    <IconeStatus status={status} />
                                    <span className="c5-contato__nome">
                                        {c.nome}
                                        <span className="c5-contato__status"> ({NOME_DO_STATUS[status]})</span>
                                        {novas > 0 && (
                                            <span className="c5-contato__novas">
                                                {' '}
                                                {novas === 1 ? '1 nova' : `${novas} novas`}
                                            </span>
                                        )}
                                    </span>
                                    <span className="c5-contato__frase">{fraseDe(c)}</span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </Janela>

            <Janela
                titulo={contato ? `${contato.nome} - Conversa` : 'Conversa'}
                icone={<IconePapo />}
                ativa={props.ativa === 'conversa'}
                efeito={props.efeitoConversa}
                onAtivar={() => props.onAtivar('conversa')}
                rotulo={contato ? `Conversa com ${contato.nome}` : 'Conversa'}
                className="c5-janela--conversa"
            >
                {contato ? (
                    <Conversa
                        {...props}
                        contato={contato}
                        mensagens={conversas.get(contato.id) ?? []}
                        digitando={quemDigita === contato.id}
                        todas={visiveis}
                    />
                ) : (
                    <p className="c5-conversa__vazia">Escolha um contato para conversar.</p>
                )}
            </Janela>
        </div>
    );
}

interface ConversaProps extends PapoProps {
    contato: Contato;
    todas: MensagemDeTarefa[];
    digitando: boolean;
}

function Conversa({ contato, mensagens, todas, digitando, nomeDoJogador, respondidas, podeResponder, cutucadas, onChamarAtencao, onResponder, onAbrirAnexo }: ConversaProps) {
    const fim = useRef<HTMLDivElement>(null);
    const status = digitando ? 'disponivel' : statusDe(contato, todas);
    const minhas = cutucadas.filter((c) => c.contatoId === contato.id);
    // A última mensagem recebida com respostas ainda abertas recebe os botões.
    const paraResponder = [...mensagens].reverse().find((m) => !ehDoJogador(m) && (m.respostas?.length ?? 0) > 0);
    const jaRespondeu =
        paraResponder &&
        (respondidas[paraResponder.id] ||
            mensagens.slice(mensagens.indexOf(paraResponder) + 1).some((m) => ehDoJogador(m)));

    useEffect(() => {
        const el = fim.current;
        if (el && typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ block: 'end' });
        }
    }, [mensagens.length, digitando, minhas.length]);

    const linhaDeCutucada = (aposId: string | null) =>
        minhas
            .filter((c) => c.aposId === aposId)
            .map((c) => (
                <li key={c.id} className="c5-sistema">
                    Você chamou a atenção de {contato.nome}.
                </li>
            ));

    // Respostas escolhidas aqui que o jogo ainda não devolveu como mensagem do jogador: eco local.
    const ecos = (m: MensagemDeTarefa) => {
        const r = respondidas[m.id];
        if (!r || mensagens.slice(mensagens.indexOf(m) + 1).some((x) => ehDoJogador(x))) {
            return null;
        }
        const texto = m.respostas?.find((x) => x.id === r)?.texto;
        return texto ? <Fala key={`${m.id}-eco`} quem={`${nomeDoJogador} diz:`} hora={null} minha corpo={texto} /> : null;
    };

    return (
        <div className="c5-conversa">
            <div className="c5-conversa__para">
                <IconeStatus status={status} />
                <div>
                    Para: <strong>{contato.nome}</strong> <span className="c5-suave">({NOME_DO_STATUS[status]})</span>
                    <span className="c5-conversa__frase">{fraseDe(contato)}</span>
                </div>
            </div>
            <div className="c5-conversa__rolagem">
            <ol className="c5-conversa__log" aria-label={`Mensagens com ${contato.nome}`} aria-live="polite">
                {linhaDeCutucada(null)}
                {mensagens.map((m) => (
                    <FalaDaMensagem key={m.id} m={m} contato={contato} nomeDoJogador={nomeDoJogador} onAbrirAnexo={onAbrirAnexo}>
                        {ecos(m)}
                        {linhaDeCutucada(m.id)}
                    </FalaDaMensagem>
                ))}
            </ol>
            <div ref={fim} />
            </div>
            <div className="c5-conversa__rodape">
            <p className="c5-conversa__digitando" aria-live="polite">
                {digitando ? (
                    <>
                        {apelido(contato.nome)} está digitando<span className="c5-reticencias" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span>
                    </>
                ) : (
                    <span className="c5-suave">
                        {mensagens.length > 0 ? `Recebida às ${[...mensagens].reverse().find((m) => !ehDoJogador(m))?.hora ?? ''}.` : ' '}
                    </span>
                )}
            </p>
                <button type="button" className="c5-botao c5-botao--atencao" onClick={() => onChamarAtencao(contato.id)}>
                    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M3 5 1 8l2 3M13 5l2 3-2 3" fill="none" stroke="#8C1D1D" strokeWidth="1.5" />
                        <rect x="6" y="2" width="4" height="12" rx="1" fill="#4A4E57" />
                        <rect x="7" y="3.5" width="2" height="5" fill="#9FD8FF" />
                    </svg>
                    Chamar atenção
                </button>
            </div>
            <div className="c5-conversa__escrever">
                {paraResponder && podeResponder && !jaRespondeu ? (
                    <RespostasRapidas
                        m={paraResponder}
                        respondida={respondidas[paraResponder.id]}
                        podeResponder={podeResponder}
                        mensagens={mensagens}
                        onResponder={onResponder}
                        rotulo="Responder"
                        esconderEnviada
                    />
                ) : (
                    <p className="c5-conversa__nada">Nada para responder agora.</p>
                )}
            </div>
        </div>
    );
}

function FalaDaMensagem({
    m,
    contato,
    nomeDoJogador,
    onAbrirAnexo,
    children,
}: {
    m: MensagemDeTarefa;
    contato: Contato;
    nomeDoJogador: string;
    onAbrirAnexo(anexo: Anexo, origem: HTMLElement): void;
    children?: ReactNode;
}) {
    const minha = ehDoJogador(m);
    return (
        <>
            {chamaAtencao(m) && <li className="c5-sistema c5-sistema--alerta">{contato.nome} chamou a sua atenção!</li>}
            <Fala quem={`${minha ? nomeDoJogador : apelido(contato.nome)} diz:`} hora={m.hora} minha={minha} corpo={semCabecalhoDoPapo(m.corpo)} cor={minha ? undefined : contato.cor} />
            {m.anexos?.map((a, i) => (
                <li key={i} className="c5-sistema c5-transferencia">
                    <span className="c5-transferencia__texto">
                        <IconeAnexo tipo={a.tipo} />{' '}
                        {minha ? 'Você enviou' : `${apelido(contato.nome)} enviou`} o arquivo <strong>{a.titulo}</strong>.
                    </span>
                    <button type="button" className="c5-link" onClick={(e) => onAbrirAnexo(a, e.currentTarget)}>
                        Abrir
                    </button>
                </li>
            ))}
            {children}
        </>
    );
}

function Fala({ quem, hora, minha, corpo, cor }: { quem: string; hora: string | null; minha?: boolean; corpo: string; cor?: string }) {
    return (
        <li className={`c5-fala${minha ? ' c5-fala--minha' : ''}`}>
            <span className="c5-fala__quem">
                <span className="c5-fala__marca" style={cor ? { background: cor } : undefined} aria-hidden="true" />
                {quem}
                {hora && <span className="c5-fala__hora"> ({hora})</span>}
            </span>
            <div className="c5-fala__texto">
                <CorpoDaMensagem corpo={corpo} />
            </div>
        </li>
    );
}
