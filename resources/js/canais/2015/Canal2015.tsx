import './canal2015.css';

import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { CanalProps, MensagemDeTarefa } from '../tipos';
import Caixa from './Caixa';
import Celular from './Celular';
import type { Mesa } from './mesa';
import { type Superficie, NOME_DA_SUPERFICIE, canalDoChat, chegadaDa, doJogador, pedidoDaVez, respondida, selo, superficieDa, ultimaHora } from './modelo';
import Mural from './Mural';
import { Caneca, IconeDaAba, Janela, Planta, Poster, QuadroBranco, Relogio } from './objetos';
import Prosa from './Prosa';
import { comNome } from './texto';

/** Quanto o remetente "digita" antes de a mensagem do chat ou do celular aparecer, e quanto o celular vibra. */
export const TEMPO_DIGITANDO = 900;
export const TEMPO_VIBRANDO = 1400;

type Aba = Exclude<Superficie, 'celular'>;
const ABAS: Aba[] = ['chat', 'email', 'quadro'];

/** As outras abas abertas: só cenário. "Vinte abas abertas, e a resposta está em uma delas." */
export const ABAS_DE_CENARIO = [
    'localhost:3000',
    'Closures: guia da linguagem',
    'Promise: referência',
    'Como cancelar um setTimeout?',
    'debounce: pesquisa',
    'Documentação da API de pessoas',
    'Pedido de revisão nº 212',
    'Build nº 487: passou',
    'ES2015: o que mudou',
    'Fila de downloads no navegador',
    'Rádio do coworking',
    'Reserva da sala de reunião',
    'Cardápio do almoço',
    'Planilha da campanha',
    'Retry-After: o cabeçalho',
    'Testes sem biblioteca',
    'Mapa do coworking',
];

/** Mensagem do jogador montada aqui, logo abaixo da que respondeu, enquanto o jogo não a devolve nas props. */
function mensagemDoJogador(m: MensagemDeTarefa, texto: string, nome: string): MensagemDeTarefa {
    return { id: `${m.id}~voce`, tarefa: m.tarefa, etapa: m.etapa, tipo: 'resposta', canal: m.canal, de: { id: 'voce', nome }, corpo: texto, hora: m.hora };
}

function endereco(aba: Aba, canal: string): string {
    if (aba === 'chat') return `intranet.maonaroda/prosa/#${canal}`;
    if (aba === 'email') return 'intranet.maonaroda/caixa/entrada';
    return 'intranet.maonaroda/mural/sprint';
}

/**
 * A mesa do dev em 2015, num coworking de dia: o monitor com o navegador de vinte abas (o chat do time, o e-mail
 * e o quadro de tarefas), o celular deitado na mesa e, na parede, o quadro branco com "DEBOUNCE?" riscado.
 */
export default function Canal2015({ mensagens, ativaId, lidas, novaId = null, nomeDoJogador, reduzirMovimento, onAbrir, onResponder }: CanalProps) {
    const ativa = mensagens.find((m) => m.id === ativaId) ?? null;
    const nova = mensagens.find((m) => m.id === novaId) ?? null;

    // Respostas escolhidas aqui: aparecem na hora, mesmo que o jogo ainda não as devolva nas props.
    const [locais, setLocais] = useState<Record<string, string>>({});
    const respostaDe = useCallback((m: MensagemDeTarefa) => locais[m.id] ?? respondida(m, mensagens), [locais, mensagens]);

    // Mensagem nova no chat ou no celular: o remetente digita um instante; no celular, o aparelho vibra.
    const digita = (m: MensagemDeTarefa | null) => !!m && !reduzirMovimento && !doJogador(m.de) && !lidas.has(m.id) && ['chat', 'celular'].includes(superficieDa(m));
    const [vista, setVista] = useState(novaId);
    const [digitandoId, setDigitandoId] = useState<string | null>(() => (digita(nova) ? novaId : null));
    const [vibrando, setVibrando] = useState(() => !!nova && !reduzirMovimento && superficieDa(nova) === 'celular' && !lidas.has(nova.id));
    if (novaId !== vista) {
        setVista(novaId);
        setDigitandoId(digita(nova) ? novaId : null);
        setVibrando(!!nova && !reduzirMovimento && superficieDa(nova) === 'celular' && !lidas.has(nova.id));
    }
    useEffect(() => {
        if (!digitandoId) return;
        const t = window.setTimeout(() => setDigitandoId(null), TEMPO_DIGITANDO);
        return () => window.clearTimeout(t);
    }, [digitandoId]);
    useEffect(() => {
        if (!vibrando) return;
        const t = window.setTimeout(() => setVibrando(false), TEMPO_VIBRANDO);
        return () => window.clearTimeout(t);
    }, [vibrando]);
    // Abrir a mensagem enquanto ela está sendo digitada mostra a mensagem de uma vez.
    const digitando = digitandoId && digitandoId !== ativaId ? digitandoId : null;

    // Cada mensagem nova anima uma vez só, mesmo que o jogador troque de aba e volte.
    const animadas = useRef(new Set<string>());
    const chegadaDe = (id: string) => (id === novaId && id !== digitando && !animadas.current.has(id) && nova ? chegadaDa(superficieDa(nova), reduzirMovimento) : null);
    useEffect(() => {
        if (novaId && novaId !== digitando) animadas.current.add(novaId);
    });

    const comRespostas = useMemo(() => {
        const saida: MensagemDeTarefa[] = [];
        for (const m of mensagens) {
            saida.push(m);
            const rid = locais[m.id];
            const r = rid && !respondida(m, mensagens) ? m.respostas?.find((x) => x.id === rid) : undefined;
            if (r) saida.push(mensagemDoJogador(m, r.texto, nomeDoJogador));
        }
        return saida;
    }, [mensagens, locais, nomeDoJogador]);

    const responder = useCallback(
        (m: MensagemDeTarefa, respostaId: string) => {
            if (respostaDe(m)) return;
            setLocais((x) => ({ ...x, [m.id]: respostaId }));
            onResponder?.(m.id, respostaId);
        },
        [respostaDe, onResponder],
    );

    const mesa: Mesa = {
        nome: nomeDoJogador,
        ativaId,
        lidas,
        chegadaDe,
        digitandoId: digitando,
        respostaDe,
        abrir: onAbrir,
        responder: onResponder ? responder : undefined,
    };

    const porSuperficie = (s: Superficie) => comRespostas.filter((m) => superficieDa(m) === s);
    const naoLidas = (s: Superficie) => mensagens.filter((m) => superficieDa(m) === s && selo(m, lidas) === 'novo').length;

    // A aba do navegador segue a mensagem aberta; o jogador pode trocar de aba sem abrir nada.
    const abaDaAtiva = ativa && superficieDa(ativa) !== 'celular' ? (superficieDa(ativa) as Aba) : null;
    const abaPadrao: Aba = abaDaAtiva ?? ([...mensagens].reverse().map(superficieDa).find((s) => s !== 'celular') as Aba | undefined) ?? 'chat';
    const [escolhida, setEscolhida] = useState<{ aba: Aba; ativaId: string | null } | null>(null);
    const aba = escolhida && escolhida.ativaId === ativaId ? escolhida.aba : abaPadrao;
    const botoesDasAbas = useRef<Record<Aba, HTMLButtonElement | null>>({ chat: null, email: null, quadro: null });
    const trocarDeAba = (a: Aba) => setEscolhida({ aba: a, ativaId });
    const teclaNasAbas = (e: KeyboardEvent) => {
        const i = ABAS.indexOf(aba);
        const proxima = e.key === 'ArrowRight' ? ABAS[(i + 1) % 3] : e.key === 'ArrowLeft' ? ABAS[(i + 2) % 3] : null;
        if (!proxima) return;
        e.preventDefault();
        trocarDeAba(proxima);
        botoesDasAbas.current[proxima]?.focus();
    };

    const canal = canalDoChat(mensagens);
    const hora = ultimaHora(mensagens);
    const pedido = pedidoDaVez(mensagens, ativa);
    const titulos: Record<Aba, string> = { chat: `Prosa · #${canal.nome}`, email: 'Caixa de entrada', quadro: 'Mural · quadro do time' };

    return (
        <section className="c15" data-epoca="2015" data-reduzir={reduzirMovimento || undefined} aria-label="Mesa do dev, 2015">
            <div className="c15-parede" aria-hidden="true">
                <div className="c15-parede-esq">
                    <Janela />
                </div>
                <QuadroBranco />
                <div className="c15-parede-dir">
                    <Poster />
                    <Relogio hora={hora} />
                </div>
            </div>

            <div className="c15-mesa">
                <div className="c15-monitor">
                    <div className="c15-navegador">
                        <div className="c15-abas">
                            <div className="c15-abas-de-verdade" role="tablist" aria-label="Abas do navegador" onKeyDown={teclaNasAbas}>
                                {ABAS.map((a) => {
                                    const n = naoLidas(a);
                                    return (
                                        <button
                                            key={a}
                                            ref={(el) => {
                                                botoesDasAbas.current[a] = el;
                                            }}
                                            type="button"
                                            role="tab"
                                            id={`c15-aba-${a}`}
                                            aria-controls="c15-pagina"
                                            aria-selected={aba === a}
                                            tabIndex={aba === a ? 0 : -1}
                                            className="c15-aba"
                                            onClick={() => trocarDeAba(a)}
                                            aria-label={`${NOME_DA_SUPERFICIE[a]}${n ? `, ${n} ${n === 1 ? 'nova' : 'novas'}` : ''}`}
                                        >
                                            <IconeDaAba tipo={a} />
                                            <span className="c15-aba-titulo">{titulos[a]}</span>
                                            {n > 0 && <span className="c15-contador">{n}</span>}
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="c15-abas-de-cenario" aria-hidden="true">
                                {ABAS_DE_CENARIO.map((t) => (
                                    <span key={t} className="c15-aba c15-aba-cenario">
                                        <IconeDaAba tipo="outra" />
                                        <span className="c15-aba-titulo">{t}</span>
                                    </span>
                                ))}
                            </div>
                            <span className="c15-abas-conta" aria-hidden="true">
                                {3 + ABAS_DE_CENARIO.length} abas
                            </span>
                        </div>
                        <p className="c15-endereco" aria-hidden="true">
                            <span className="c15-endereco-cadeado" />
                            {endereco(aba, canal.nome)}
                        </p>
                        <div className="c15-pagina" id="c15-pagina" role="tabpanel" aria-labelledby={`c15-aba-${aba}`}>
                            {aba === 'chat' && <Prosa mensagens={porSuperficie('chat')} todas={mensagens} mesa={mesa} />}
                            {aba === 'email' && <Caixa mensagens={porSuperficie('email')} mesa={mesa} />}
                            {aba === 'quadro' && <Mural mensagens={porSuperficie('quadro')} todas={mensagens} mesa={mesa} />}
                        </div>
                    </div>
                </div>

                <aside className="c15-lado" aria-label="Na mesa">
                    {pedido && (
                        <p className="c15-postit" aria-label={`Bilhete colado no monitor: ${comNome(pedido, nomeDoJogador)}`}>
                            <span className="c15-postit-rotulo" aria-hidden="true">
                                pra hoje
                            </span>
                            {comNome(pedido, nomeDoJogador)}
                        </p>
                    )}
                    <div className="c15-celular-lugar" data-lugar="celular">
                        <Celular mensagens={porSuperficie('celular')} mesa={mesa} hora={hora ?? '09:00'} vibrando={vibrando} />
                    </div>
                    <div className="c15-canto" aria-hidden="true">
                        <Caneca />
                        <Planta />
                    </div>
                </aside>
            </div>
        </section>
    );
}
