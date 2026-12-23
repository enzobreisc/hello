/**
 * Pombal, o cliente de e-mail inventado de 2005: pastas à esquerda, lista de mensagens em cima e painel de
 * leitura embaixo (o arranjo de três painéis da época, sem abas). Cada demanda chega aqui como e-mail novo.
 */
import { useMemo, type ReactNode } from 'react';

import type { Anexo, MensagemDeTarefa } from '../tipos';
import { citacaoDe, copiaDe, ehDoJogador, programaDe, remetente } from './conversa';
import {
    IconeAnexo,
    IconeBaixa,
    IconeBandeira,
    IconeClipe,
    IconeEntrada,
    IconeEnvelope,
    IconeEnviados,
    IconePombal,
} from './icones';
import { Janela } from './Janela';
import { RespostasRapidas } from './RespostasRapidas';
import { CorpoDaMensagem, textoPuro } from './texto';

export type Pasta = 'entrada' | 'enviados';

interface CorreioProps {
    mensagens: MensagemDeTarefa[];
    lidas: ReadonlySet<string>;
    abertaId: string | null;
    novaId: string | null;
    pasta: Pasta;
    nomeDoJogador: string;
    ativa: boolean;
    efeito: string | null;
    respondidas: Readonly<Record<string, string>>;
    podeResponder: boolean;
    onPasta(p: Pasta): void;
    onAtivar(): void;
    onAbrir(id: string): void;
    onResponder(mensagemId: string, respostaId: string): void;
    onAbrirAnexo(anexo: Anexo, origem: HTMLElement): void;
}

/** O que o leitor de tela fala de cada linha da lista, com as pausas certas. */
function rotuloDaLinha(m: MensagemDeTarefa, lida: boolean, mensagens: MensagemDeTarefa[]): string {
    const partes = [
        lida ? '' : 'Não lida.',
        m.urgencia === 'alta' ? 'Prioridade alta.' : m.urgencia === 'baixa' ? 'Prioridade baixa.' : '',
        m.anexos?.length ? 'Com anexo.' : '',
        ehDoJogador(m) ? `Para ${copiaDe(m, mensagens)[0]?.nome ?? ''}.` : `De ${m.de.nome}.`,
        `${m.assunto ?? textoPuro(m.corpo).slice(0, 60)}.`,
        `Recebido às ${m.hora}.`,
    ];
    return partes.filter(Boolean).join(' ');
}

const nomeDe = (m: MensagemDeTarefa, jogador: string) => (ehDoJogador(m) ? jogador : m.de.nome);

function Prioridade({ m }: { m: MensagemDeTarefa }) {
    if (m.urgencia === 'alta') {
        return (
            <>
                <IconeBandeira />
                <span className="visualmente-oculto">Prioridade alta. </span>
            </>
        );
    }
    if (m.urgencia === 'baixa') {
        return (
            <>
                <IconeBaixa />
                <span className="visualmente-oculto">Prioridade baixa. </span>
            </>
        );
    }
    return null;
}

export function Correio(props: CorreioProps) {
    const { mensagens, lidas, abertaId, novaId, pasta, nomeDoJogador, respondidas } = props;
    const emails = useMemo(() => mensagens.filter((m) => programaDe(m) === 'correio'), [mensagens]);
    const recebidos = emails.filter((m) => !ehDoJogador(m));
    const enviados = emails.filter((m) => ehDoJogador(m));
    const naoLidos = recebidos.filter((m) => !lidas.has(m.id)).length;
    // A mais nova em cima, como no programa de verdade.
    const lista = [...(pasta === 'entrada' ? recebidos : enviados)].reverse();
    const aberta = emails.find((m) => m.id === abertaId) ?? null;

    const titulo = `${pasta === 'entrada' ? 'Caixa de entrada' : 'Itens enviados'} - Pombal`;

    return (
        <Janela
            titulo={titulo}
            icone={<IconePombal />}
            ativa={props.ativa}
            efeito={props.efeito}
            onAtivar={props.onAtivar}
            rotulo="Pombal, e-mail"
            className="c5-janela--correio"
        >
            <div className="c5-menu" aria-hidden="true">
                <span>Arquivo</span>
                <span>Editar</span>
                <span>Exibir</span>
                <span>Mensagem</span>
                <span>Ajuda</span>
            </div>
            <div className="c5-correio">
                <nav className="c5-pastas" aria-label="Pastas">
                    <div className="c5-pastas__titulo">Pastas</div>
                    <button
                        type="button"
                        className="c5-pasta"
                        aria-current={pasta === 'entrada' ? 'true' : undefined}
                        onClick={() => props.onPasta('entrada')}
                        aria-label={naoLidos ? `Caixa de entrada, ${naoLidos} ${naoLidos === 1 ? 'não lida' : 'não lidas'}` : 'Caixa de entrada'}
                    >
                        <IconeEntrada />
                        <span className={naoLidos ? 'c5-negrito' : undefined}>
                            Caixa de entrada
                            {naoLidos > 0 && <span className="c5-pasta__conta"> ({naoLidos})</span>}
                        </span>
                    </button>
                    <button
                        type="button"
                        className="c5-pasta"
                        aria-current={pasta === 'enviados' ? 'true' : undefined}
                        onClick={() => props.onPasta('enviados')}
                    >
                        <IconeEnviados />
                        <span>Itens enviados</span>
                    </button>
                </nav>

                <div className="c5-correio__direita">
                    <div className="c5-lista" role="region" aria-label={pasta === 'entrada' ? 'Mensagens recebidas' : 'Mensagens enviadas'}>
                        <div className="c5-lista__cabecalho" aria-hidden="true">
                            <span className="c5-col c5-col--icone" title="Prioridade">
                                !
                            </span>
                            <span className="c5-col c5-col--icone" title="Anexo">
                                <IconeClipe tamanho={14} />
                            </span>
                            <span className="c5-col c5-col--icone" />
                            <span className="c5-col c5-col--de">{pasta === 'entrada' ? 'De' : 'Para'}</span>
                            <span className="c5-col c5-col--assunto">Assunto</span>
                            <span className="c5-col c5-col--hora">Recebido</span>
                        </div>
                        <ul className="c5-lista__itens">
                            {lista.length === 0 && (
                                <li className="c5-lista__vazia">
                                    {pasta === 'entrada' ? 'Nenhuma mensagem nesta pasta.' : 'Você ainda não respondeu nenhum e-mail.'}
                                </li>
                            )}
                            {lista.map((m) => {
                                const lida = ehDoJogador(m) || lidas.has(m.id);
                                const classes = [
                                    'c5-linha',
                                    lida ? '' : 'c5-linha--nova',
                                    m.id === abertaId ? 'c5-linha--aberta' : '',
                                    m.id === novaId ? 'c5-linha--chegou' : '',
                                ].join(' ');
                                return (
                                    <li key={m.id}>
                                        <button
                                            type="button"
                                            className={classes}
                                            aria-label={rotuloDaLinha(m, lida, mensagens)}
                                            aria-current={m.id === abertaId ? 'true' : undefined}
                                            onClick={() => props.onAbrir(m.id)}
                                        >
                                            <span className="c5-col c5-col--icone">
                                                <Prioridade m={m} />
                                            </span>
                                            <span className="c5-col c5-col--icone">
                                                {m.anexos?.length ? (
                                                    <>
                                                        <IconeClipe />
                                                        <span className="visualmente-oculto">Com anexo. </span>
                                                    </>
                                                ) : null}
                                            </span>
                                            <span className="c5-col c5-col--icone">
                                                <IconeEnvelope aberto={lida} />
                                                {!lida && <span className="visualmente-oculto">Não lida. </span>}
                                            </span>
                                            <span className="c5-col c5-col--de">
                                                {ehDoJogador(m) ? (copiaDe(m, mensagens)[0]?.nome ?? '') : m.de.nome}
                                            </span>
                                            <span className="c5-col c5-col--assunto">{m.assunto ?? textoPuro(m.corpo).slice(0, 60)}</span>
                                            <span className="c5-col c5-col--hora">{m.hora}</span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>

                    <Leitura
                        m={aberta}
                        mensagens={mensagens}
                        nomeDoJogador={nomeDoJogador}
                        respondida={aberta ? respondidas[aberta.id] : undefined}
                        podeResponder={props.podeResponder}
                        onResponder={props.onResponder}
                        onAbrirAnexo={props.onAbrirAnexo}
                        vazio={
                            naoLidos > 0
                                ? `Você tem ${naoLidos} ${naoLidos === 1 ? 'mensagem nova' : 'mensagens novas'}. Escolha uma na lista para ler.`
                                : 'Escolha uma mensagem na lista para ler.'
                        }
                    />
                </div>
            </div>
        </Janela>
    );
}

function Cabecalho({ rotulo, children }: { rotulo: string; children: ReactNode }) {
    return (
        <div className="c5-leitura__campo">
            <dt>{rotulo}</dt>
            <dd>{children}</dd>
        </div>
    );
}

interface LeituraProps {
    m: MensagemDeTarefa | null;
    mensagens: MensagemDeTarefa[];
    nomeDoJogador: string;
    respondida?: string;
    podeResponder: boolean;
    vazio: string;
    onResponder(mensagemId: string, respostaId: string): void;
    onAbrirAnexo(anexo: Anexo, origem: HTMLElement): void;
}

function Leitura({ m, mensagens, nomeDoJogador, respondida, podeResponder, vazio, onResponder, onAbrirAnexo }: LeituraProps) {
    if (!m) {
        return (
            <div className="c5-leitura c5-leitura--vazia" role="region" aria-label="Painel de leitura">
                <p>{vazio}</p>
            </div>
        );
    }
    const copia = copiaDe(m, mensagens);
    const citada = citacaoDe(m, mensagens);
    const para = ehDoJogador(m) ? (copia[0]?.nome ?? '') : nomeDoJogador;

    return (
        <article className="c5-leitura" aria-label={`Mensagem: ${m.assunto ?? 'sem assunto'}`}>
            <div className="c5-leitura__topo">
                <h3 className="c5-leitura__assunto">{m.assunto ?? '(sem assunto)'}</h3>
                {m.urgencia === 'alta' && (
                    <p className="c5-faixa c5-faixa--alta">
                        <IconeBandeira /> Esta mensagem foi enviada com prioridade alta.
                    </p>
                )}
                <dl className="c5-leitura__campos">
                    <Cabecalho rotulo="De:">
                        <strong>{nomeDe(m, nomeDoJogador)}</strong>
                        {remetente(m) && <span className="c5-suave"> ({remetente(m)?.papel})</span>}
                    </Cabecalho>
                    <Cabecalho rotulo="Data:">{m.hora}</Cabecalho>
                    <Cabecalho rotulo="Para:">{para}</Cabecalho>
                    {!ehDoJogador(m) && copia.length > 0 && <Cabecalho rotulo="Cc:">{copia.map((c) => c.nome).join('; ')}</Cabecalho>}
                </dl>
                {m.anexos && m.anexos.length > 0 && (
                    <div className="c5-anexos">
                        <span className="c5-anexos__rotulo">
                            <IconeClipe /> Anexos ({m.anexos.length}):
                        </span>
                        <ul>
                            {m.anexos.map((a, i) => (
                                <li key={i}>
                                    <button
                                        type="button"
                                        className="c5-anexo-botao"
                                        onClick={(e) => onAbrirAnexo(a, e.currentTarget)}
                                    >
                                        <IconeAnexo tipo={a.tipo} />
                                        <span>{a.titulo}</span>
                                        {a.tipo === 'arquivo' && <span className="c5-suave">{a.tamanho}</span>}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
            <div className="c5-leitura__corpo">
                <CorpoDaMensagem corpo={m.corpo} />
                {citada && (
                    <div className="c5-original">
                        <p className="c5-original__linha">----- Mensagem original -----</p>
                        <p className="c5-original__quem">
                            Em {citada.hora}, {nomeDe(citada, nomeDoJogador)} escreveu:
                        </p>
                        <blockquote className="c5-citacao">
                            <CorpoDaMensagem corpo={citada.corpo} />
                        </blockquote>
                    </div>
                )}
            </div>
            <RespostasRapidas
                m={m}
                respondida={respondida}
                podeResponder={podeResponder}
                mensagens={mensagens}
                onResponder={onResponder}
                rotulo="Responder rápido"
            />
        </article>
    );
}
