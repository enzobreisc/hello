/**
 * Canal de 2005: a mesa do dev com o monitor LCD recém-comprado e, na tela, o Pombal (e-mail) e o Papo
 * (mensageiro). Cada demanda chega como e-mail novo, com aviso na bandeja; a chefe e os colegas falam pelo
 * mensageiro; o celular de plantão recebe torpedo. Contrato em ../tipos.ts.
 *
 * Em tela larga a mesa aparece em volta do monitor; em tela estreita sobra só a moldura, e o celular passa para
 * a bandeja (não cabe na mesa).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { Anexo, CanalProps, MensagemDeTarefa } from '../tipos';
import { CelularAberto, CelularNaMesa } from './Celular';
import { conversasDoPapo, contatosDoPapo, chamaAtencao, ehDoJogador, horaDoRelogio, programaDe, remetente, type Programa } from './conversa';
import { Correio, type Pasta } from './Correio';
import { IconeCelular, IconePapo, IconePombal } from './icones';
import { Caneca, Gabinete, PeDoMonitor, Poster, PostIts, Relogio, TuboDeCd, Ventilador } from './Mesa';
import { Notificacao } from './Notificacao';
import { Papo, type Cutucada } from './Papo';
import { textoPuro } from './texto';
import { Visualizador } from './Visualizador';

import './canal2005.css';

/** Quanto tempo a pessoa "digita" antes de a mensagem aparecer no mensageiro. */
export const TEMPO_DIGITANDO = 1600;
/** Duração da sacudida de "chamar atenção" (ou do piscar, com movimento reduzido). */
export const TEMPO_SACUDIDA = 700;
/** O balão da bandeja fica pouco: ele sobe no canto onde o Papo mostra as respostas. */
export const TEMPO_DO_BALAO = 5000;

type QualJanela = 'correio' | 'contatos' | 'conversa';

const SIMBOLO = (
    <svg width="20" height="20" viewBox="0 0 100 100" aria-hidden="true">
        <path d="M14 6h52l20 20v68H14z" fill="#F2F0E8" />
        <path d="M66 6v20h20" fill="#A9A79F" />
        <path d="M34 26v44M34 46q4-8 14-8t12 10v22" fill="none" stroke="#101218" strokeWidth="9" />
        {['#5CFF8F', '#C9C6BC', '#4F74E8', '#FF8A4C', '#FFD84A', '#B79CFF'].map((c, i) => (
            <rect key={c} x={14 + i * 12} y="82" width="12" height="12" fill={c} />
        ))}
    </svg>
);

export default function Canal2005(props: CanalProps) {
    const { mensagens, respostas, ativaId, lidas, novaId = null, nomeDoJogador, reduzirMovimento, onAbrir, onResponder } = props;

    const programaDoId = useCallback((id: string | null) => {
        const m = id ? mensagens.find((x) => x.id === id) : undefined;
        return m ? programaDe(m) : null;
    }, [mensagens]);

    const contatoDe = useCallback(
        (id: string | null): string | null => {
            if (!id) {
                return null;
            }
            for (const [dono, lista] of conversasDoPapo(mensagens)) {
                if (lista.some((m) => m.id === id)) {
                    return dono;
                }
            }
            return null;
        },
        [mensagens],
    );

    const [janela, setJanela] = useState<QualJanela>(() => (programaDoId(ativaId) === 'papo' ? 'conversa' : 'correio'));
    const [pasta, setPasta] = useState<Pasta>('entrada');
    const [emailId, setEmailId] = useState<string | null>(() => (programaDoId(ativaId) === 'correio' ? ativaId : null));
    const [contatoId, setContatoId] = useState<string | null>(() => {
        const doAtivo = contatoDe(ativaId);
        if (doAtivo) {
            return doAtivo;
        }
        const contatos = contatosDoPapo(mensagens);
        return contatos.length ? contatos[contatos.length - 1].id : null;
    });
    const [digitandoId, setDigitandoId] = useState<string | null>(null);
    const [aviso, setAviso] = useState<string | null>(null);
    const [sacudir, setSacudir] = useState(0);
    const [respondidas, setRespondidas] = useState<Record<string, string>>(() => ({ ...respostas }));
    // O servidor guarda as respostas: o que ele diz entra no estado local (recarregar a página não apaga).
    useEffect(() => {
        if (respostas) setRespondidas((a) => ({ ...a, ...respostas }));
    }, [respostas]);
    const [cutucadas, setCutucadas] = useState<Cutucada[]>([]);
    const [anexo, setAnexo] = useState<Anexo | null>(null);
    const [celularAberto, setCelularAberto] = useState(false);
    const [celularChegando, setCelularChegando] = useState(false);
    const voltarFoco = useRef<HTMLElement | null>(null);
    // A fase pode recriar a lista a cada render: os efeitos leem a lista daqui e só reagem quando o id muda.
    const mensagensRef = useRef(mensagens);
    mensagensRef.current = mensagens;
    const ativaRef = useRef(ativaId);
    ativaRef.current = ativaId;
    const ativaExiste = ativaId ? mensagens.some((m) => m.id === ativaId) : false;
    const novaExiste = novaId ? mensagens.some((m) => m.id === novaId) : false;

    // A mensagem aberta pelo jogo (ativaId) leva o programa certo para a frente.
    useEffect(() => {
        const lista = mensagensRef.current;
        const m = ativaId ? lista.find((x) => x.id === ativaId) : undefined;
        if (!m) {
            return;
        }
        const programa = programaDe(m);
        if (programa === 'correio') {
            setEmailId(m.id);
            setPasta(ehDoJogador(m) ? 'enviados' : 'entrada');
        } else if (programa === 'papo') {
            for (const [dono, conversa] of conversasDoPapo(lista)) {
                if (conversa.some((x) => x.id === m.id)) {
                    setContatoId(dono);
                }
            }
        }
    }, [ativaId, ativaExiste]);

    // Chegada: e-mail e torpedo sobem o aviso da bandeja; no mensageiro a pessoa digita antes e a conversa vem para a frente.
    useEffect(() => {
        const nova = novaId ? mensagensRef.current.find((m) => m.id === novaId) : undefined;
        if (!nova || ehDoJogador(nova)) {
            return;
        }
        const programa = programaDe(nova);
        const timers: number[] = [];
        if (programa === 'papo') {
            setDigitandoId(nova.id);
            setContatoId(nova.de.id);
            timers.push(
                window.setTimeout(() => {
                    setDigitandoId(null);
                    // Sem balão: a conversa já está aberta na frente, e o balão cobriria as respostas.
                    if (chamaAtencao(nova)) {
                        setSacudir((n) => n + 1);
                        setJanela('conversa');
                    }
                }, TEMPO_DIGITANDO),
            );
        } else if (!(programa === 'correio' && nova.id === ativaRef.current)) {
            // E-mail que o jogo já abriu na frente dispensa o balão: ele só cobriria as respostas do Papo.
            setAviso(nova.id);
            if (programa === 'celular') {
                setCelularChegando(true);
                timers.push(window.setTimeout(() => setCelularChegando(false), 1500));
            }
        }
        return () => {
            timers.forEach((t) => window.clearTimeout(t));
            setDigitandoId(null);
        };
    }, [novaId, novaExiste]);

    // A sacudida dura pouco e pode se repetir.
    useEffect(() => {
        if (!sacudir) {
            return;
        }
        const t = window.setTimeout(() => setSacudir(0), TEMPO_SACUDIDA);
        return () => window.clearTimeout(t);
    }, [sacudir]);

    const abrirEmail = (id: string) => {
        setEmailId(id);
        setJanela('correio');
        if (aviso === id) {
            setAviso(null);
        }
        onAbrir(id);
    };

    const naoLidasDoContato = (id: string) =>
        (conversasDoPapo(mensagens).get(id) ?? []).filter((m) => !ehDoJogador(m) && !lidas.has(m.id) && m.id !== digitandoId);

    const abrirContato = (id: string) => {
        setContatoId(id);
        setJanela('conversa');
        const naoLidas = naoLidasDoContato(id);
        if (naoLidas.length) {
            naoLidas.forEach((m) => onAbrir(m.id));
        } else {
            const ultima = [...(conversasDoPapo(mensagens).get(id) ?? [])].reverse().find((m) => !ehDoJogador(m));
            if (ultima) {
                onAbrir(ultima.id);
            }
        }
        if (aviso && contatoDe(aviso) === id) {
            setAviso(null);
        }
    };

    const ativarJanela = (qual: QualJanela) => {
        setJanela(qual);
        // Mexer no Papo dispensa o balão, que sobe bem em cima das respostas.
        if (qual !== 'correio') {
            setAviso(null);
        }
        // Olhar a conversa aberta é ler o que chegou nela.
        if (qual === 'conversa' && contatoId) {
            naoLidasDoContato(contatoId).forEach((m) => onAbrir(m.id));
        }
    };

    const responder = (mensagemId: string, respostaId: string) => {
        setRespondidas((r) => ({ ...r, [mensagemId]: respostaId }));
        onResponder?.(mensagemId, respostaId);
    };

    const chamarAtencao = (id: string) => {
        const conversa = conversasDoPapo(mensagens).get(id) ?? [];
        const ultima = conversa[conversa.length - 1];
        setCutucadas((c) => [...c, { id: `cutucada-${c.length + 1}`, contatoId: id, aposId: ultima?.id ?? null }]);
        setSacudir((n) => n + 1);
    };

    const abrirAnexo = (a: Anexo, origem: HTMLElement) => {
        voltarFoco.current = origem;
        setAnexo(a);
    };
    const fecharAnexo = () => {
        setAnexo(null);
        voltarFoco.current?.focus();
    };

    const abrirCelular = (origem: HTMLElement) => {
        voltarFoco.current = origem;
        setCelularAberto(true);
        if (aviso && programaDoId(aviso) === 'celular') {
            setAviso(null);
        }
    };
    const fecharCelular = () => {
        setCelularAberto(false);
        voltarFoco.current?.focus();
    };

    const torpedos = useMemo(() => mensagens.filter((m) => programaDe(m) === 'celular'), [mensagens]);
    const torpedosNaoLidos = torpedos.filter((m) => !ehDoJogador(m) && !lidas.has(m.id)).length;
    const emailsNaoLidos = mensagens.filter((m) => programaDe(m) === 'correio' && !ehDoJogador(m) && !lidas.has(m.id)).length;
    const papoNaoLidas = mensagens.filter((m) => programaDe(m) === 'papo' && !ehDoJogador(m) && !lidas.has(m.id) && m.id !== digitandoId).length;
    const hora = horaDoRelogio(mensagens.filter((m) => m.id !== digitandoId));

    const mensagemDoAviso = aviso ? mensagens.find((m) => m.id === aviso) : undefined;
    const efeitoSacudir = sacudir ? (reduzirMovimento ? 'c5-pisca' : 'c5-sacode') : null;

    return (
        <div
            className={`c5${reduzirMovimento ? ' c5--reduzido' : ''}`}
            data-epoca="2005"
            data-testid="canal-2005"
        >
            <div className="c5-cena">
            <div className="c5-parede" aria-hidden="true">
                <Poster />
                <Relogio hora={hora} />
            </div>
            <div className="c5-tampo" aria-hidden="true" />
            <div className="c5-lado c5-lado--esq" aria-hidden="true">
                <Gabinete />
                <TuboDeCd />
            </div>
            <div className="c5-lado c5-lado--dir">
                <Ventilador />
                <CelularNaMesa
                    naoLidos={torpedosNaoLidos}
                    chegando={celularChegando}
                    reduzirMovimento={reduzirMovimento}
                    onAbrir={abrirCelular}
                />
            </div>
            <PeDoMonitor />
            <Caneca />

            <div className="c5-monitor">
                <PostIts />
                <div className="c5-tela">
                    <div className="c5-area">
                        <span className="c5-papel-de-parede" aria-hidden="true">
                            hello<b>.sql</b>
                        </span>
                        <Correio
                            mensagens={mensagens}
                            lidas={lidas}
                            abertaId={emailId}
                            novaId={novaId}
                            pasta={pasta}
                            nomeDoJogador={nomeDoJogador}
                            ativa={janela === 'correio'}
                            efeito={null}
                            respondidas={respondidas}
                            podeResponder={Boolean(onResponder)}
                            onPasta={setPasta}
                            onAtivar={() => ativarJanela('correio')}
                            onAbrir={abrirEmail}
                            onResponder={responder}
                            onAbrirAnexo={abrirAnexo}
                        />
                        <Papo
                            mensagens={mensagens}
                            lidas={lidas}
                            contatoId={contatoId}
                            digitandoId={digitandoId}
                            nomeDoJogador={nomeDoJogador}
                            ativa={janela === 'correio' ? null : janela}
                            efeitoConversa={efeitoSacudir}
                            respondidas={respondidas}
                            podeResponder={Boolean(onResponder)}
                            cutucadas={cutucadas}
                            onAtivar={ativarJanela}
                            onAbrirContato={abrirContato}
                            onChamarAtencao={chamarAtencao}
                            onResponder={responder}
                            onAbrirAnexo={abrirAnexo}
                        />
                        {anexo && <Visualizador anexo={anexo} onFechar={fecharAnexo} />}
                    </div>

                    <div className="c5-barra">
                        <span className="c5-barra__hello" aria-hidden="true">
                            {SIMBOLO}
                            hello
                        </span>
                        <div className="c5-barra__tarefas">
                            <button
                                type="button"
                                className="c5-barra__tarefa"
                                aria-pressed={janela === 'correio'}
                                onClick={() => ativarJanela('correio')}
                            >
                                <IconePombal />
                                <span>Pombal{emailsNaoLidos ? ` (${emailsNaoLidos})` : ''}</span>
                            </button>
                            <button
                                type="button"
                                className={`c5-barra__tarefa${papoNaoLidas && janela !== 'conversa' ? ' c5-barra__tarefa--pisca' : ''}`}
                                aria-pressed={janela !== 'correio'}
                                onClick={() => ativarJanela('conversa')}
                            >
                                <IconePapo />
                                <span>Papo{papoNaoLidas ? ` (${papoNaoLidas})` : ''}</span>
                            </button>
                        </div>
                        <div className="c5-bandeja">
                            <span className="c5-bandeja__icone" title={emailsNaoLidos ? `${emailsNaoLidos} e-mails não lidos` : 'Pombal'} aria-hidden="true">
                                <IconePombal />
                                {emailsNaoLidos > 0 && <span className="c5-bandeja__ponto" />}
                            </span>
                            <span className="c5-bandeja__icone" aria-hidden="true">
                                <IconePapo />
                            </span>
                            <button
                                type="button"
                                className="c5-bandeja__celular"
                                onClick={(e) => abrirCelular(e.currentTarget)}
                                aria-label={torpedosNaoLidos ? `Celular: ${torpedosNaoLidos} torpedo(s) novo(s)` : 'Celular'}
                            >
                                <IconeCelular />
                                {torpedosNaoLidos > 0 && <span className="c5-bandeja__ponto" />}
                            </button>
                            <span className="c5-bandeja__hora">{hora ?? ''}</span>
                            {mensagemDoAviso && (
                                <Notificacao
                                    key={mensagemDoAviso.id}
                                    programa={programaDe(mensagemDoAviso)}
                                    titulo={tituloDoAviso(mensagemDoAviso)}
                                    texto={mensagemDoAviso.assunto ?? textoPuro(mensagemDoAviso.corpo)}
                                    reduzirMovimento={reduzirMovimento}
                                    duracao={TEMPO_DO_BALAO}
                                    onFechar={() => setAviso(null)}
                                    onAbrir={() => {
                                        const p = programaDe(mensagemDoAviso);
                                        setAviso(null);
                                        if (p === 'correio') {
                                            setPasta('entrada');
                                            abrirEmail(mensagemDoAviso.id);
                                        } else if (p === 'papo') {
                                            abrirContato(mensagemDoAviso.de.id);
                                        } else {
                                            voltarFoco.current = null;
                                            setCelularAberto(true);
                                        }
                                    }}
                                />
                            )}
                        </div>
                    </div>
                </div>
                <div className="c5-moldura-base" aria-hidden="true">
                    <span className="c5-moldura-base__marca">CRISTAL 17</span>
                    <span className="c5-moldura-base__botoes">
                        <i />
                        <i />
                        <i className="c5-moldura-base__led" />
                    </span>
                </div>
            </div>

            {celularAberto && (
                <CelularAberto torpedos={torpedos} lidas={lidas} nomeDoJogador={nomeDoJogador} onAbrir={onAbrir} onFechar={fecharCelular} />
            )}
            </div>
        </div>
    );
}

const PALAVRA: Record<Programa, string> = {
    correio: 'Novo e-mail de',
    papo: 'Mensagem de',
    celular: 'Torpedo de',
};

function tituloDoAviso(m: MensagemDeTarefa): string {
    const r = remetente(m);
    return `${PALAVRA[programaDe(m)]} ${r?.nome ?? ''}`.trim();
}

export { Canal2005 };
