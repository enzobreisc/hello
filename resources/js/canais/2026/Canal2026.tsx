import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import type { CanalProps, MensagemDeTarefa } from '../tipos';
import { VisualizadorDeAnexo } from './Anexos';
import Celular from './Celular';
import Chat from './Chat';
import type { Mesa } from './contexto';
import { Caneca, Fones, Janela, Planta, Prateleira, Relogio, Teclado } from './desenhos';
import type { ChaveDeReacao } from './desenhos';
import Notebook from './Notebook';
import { TOM_DE_REACAO, horaDaMesa, nomeDoCanal, superficieDe } from './superficie';
import './canal2026.css';

/** Quanto o remetente "digita" antes de a mensagem nova aparecer, e quanto o celular vibra. */
export const TEMPO_DIGITANDO_MS = 900;
export const TEMPO_VIBRANDO_MS = 1400;

/** Resposta do jogador, montada aqui para aparecer na conversa logo abaixo da mensagem respondida. */
function mensagemDoJogador(m: MensagemDeTarefa, texto: string, nome: string): MensagemDeTarefa {
    return { id: `${m.id}~voce`, tarefa: m.tarefa, etapa: m.etapa, tipo: 'resposta', canal: m.canal, de: { id: 'voce', nome }, corpo: texto, hora: m.hora };
}

/**
 * Canal de 2026: a mesa do dev. O monitor tem o chat de equipe (Mutirão), o notebook ao lado tem o
 * painel de alertas e o e-mail (Correio), e o celular de plantão fica deitado na mesa (Recado).
 * Respostas e reações são estado local: o contrato só avisa o pai (onResponder) e não volta com elas.
 */
export default function Canal2026({ mensagens, respostas, ativaId, lidas, novaId, nomeDoJogador, reduzirMovimento, onAbrir, onResponder }: CanalProps) {
    const [respondidas, setRespondidas] = useState<Record<string, string>>(() => ({ ...respostas }));
    // O servidor guarda as respostas: o que ele diz entra no estado local (recarregar a página não apaga).
    useEffect(() => {
        if (respostas) setRespondidas((a) => ({ ...a, ...respostas }));
    }, [respostas]);
    const [reacoes, setReacoes] = useState<Record<string, ChaveDeReacao[]>>({});
    const [anexo, setAnexo] = useState<{ mensagemId: string; indice: number } | null>(null);
    const [digitandoId, setDigitandoId] = useState<string | null>(null);
    const [chegandoId, setChegandoId] = useState<string | null>(null);
    const [vibrando, setVibrando] = useState(false);
    const [celularAberto, setCelularAberto] = useState(false);
    const quemAbriuOAnexo = useRef<HTMLElement | null>(null);

    // Mensagem nova: o remetente "digita" um instante (chat e celular), depois ela chega. No celular, vibra.
    useEffect(() => {
        if (!novaId) return;
        const nova = mensagens.find((m) => m.id === novaId);
        if (!nova) return;
        const sup = superficieDe(nova);
        const digita = (sup === 'chat' || sup === 'celular') && nova.de.id !== 'voce';
        const timers: number[] = [];
        const chegar = () => {
            setDigitandoId(null);
            setChegandoId(novaId);
            if (sup === 'celular') {
                setVibrando(true);
                timers.push(window.setTimeout(() => setVibrando(false), TEMPO_VIBRANDO_MS));
            }
        };
        if (digita) {
            setDigitandoId(novaId);
            timers.push(window.setTimeout(chegar, TEMPO_DIGITANDO_MS));
        } else {
            chegar();
        }
        return () => {
            timers.forEach((t) => window.clearTimeout(t));
            setDigitandoId(null);
        };
    }, [novaId]); // só a chegada de uma mensagem nova reinicia o "digitando"

    // Abrir uma mensagem do celular destrava o celular.
    useEffect(() => {
        const ativa = mensagens.find((m) => m.id === ativaId);
        if (ativa && superficieDe(ativa) === 'celular') setCelularAberto(true);
    }, [ativaId, mensagens]);

    const comRespostas = useMemo(() => {
        const saida: MensagemDeTarefa[] = [];
        for (const m of mensagens) {
            saida.push(m);
            const rid = respondidas[m.id];
            const r = rid ? m.respostas?.find((x) => x.id === rid) : undefined;
            if (r && r.tom !== TOM_DE_REACAO && superficieDe(m) !== 'incidente' && superficieDe(m) !== 'email') saida.push(mensagemDoJogador(m, r.texto, nomeDoJogador));
        }
        return saida;
    }, [mensagens, respondidas, nomeDoJogador]);

    const responder = useCallback(
        (m: MensagemDeTarefa, respostaId: string) => {
            if (respondidas[m.id]) return;
            setRespondidas((x) => ({ ...x, [m.id]: respostaId }));
            onResponder?.(m.id, respostaId);
        },
        [respondidas, onResponder],
    );

    const reagir = useCallback(
        (m: MensagemDeTarefa, k: ChaveDeReacao) => {
            const tinha = (reacoes[m.id] ?? []).includes(k);
            setReacoes((x) => ({ ...x, [m.id]: tinha ? (x[m.id] ?? []).filter((y) => y !== k) : [...(x[m.id] ?? []), k] }));
            // Reação sugerida pela mensagem conta como resposta (uma vez só).
            const sugerida = m.respostas?.find((r) => r.tom === TOM_DE_REACAO && r.texto === k);
            if (!tinha && sugerida && !respondidas[m.id]) {
                setRespondidas((x) => ({ ...x, [m.id]: sugerida.id }));
                onResponder?.(m.id, sugerida.id);
            }
        },
        [reacoes, respondidas, onResponder],
    );

    const vazio = useMemo(() => new Set<ChaveDeReacao>(), []);
    const mesa: Mesa = {
        nomeDoJogador,
        reduzir: reduzirMovimento,
        ativaId,
        lidas,
        chegandoId,
        digitandoId,
        reacoesDe: (id) => (reacoes[id] ? new Set(reacoes[id]) : vazio),
        respostaDe: (id) => respondidas[id] ?? null,
        abrir: onAbrir,
        reagir,
        responder,
        abrirAnexo: (m, indice, botao) => {
            quemAbriuOAnexo.current = botao;
            setAnexo({ mensagemId: m.id, indice });
            onAbrir(m.id);
        },
    };

    const chat = comRespostas.filter((m) => superficieDe(m) === 'chat');
    const celular = comRespostas.filter((m) => superficieDe(m) === 'celular');
    const notebook = comRespostas.filter((m) => {
        const s = superficieDe(m);
        return s === 'incidente' || s === 'email';
    });
    const hora = horaDaMesa(mensagens.filter((m) => m.id !== digitandoId));
    const canal = nomeDoCanal(mensagens);
    const anexoAberto = anexo ? mensagens.find((m) => m.id === anexo.mensagemId)?.anexos?.[anexo.indice] : undefined;
    const temAlerta = notebook.some((m) => superficieDe(m) === 'incidente' && m.urgencia === 'alta' && !respondidas[m.id]);

    return (
        <div className="c26" data-epoca="2026" data-reduzir={reduzirMovimento ? '' : undefined} data-alerta={temAlerta ? '' : undefined}>
            <div className="c26-sala">
            <div className="c26-mesa">
                <div className="c26-lugar-notebook">
                    <div className="c26-parede" aria-hidden="true">
                        <Janela />
                    </div>
                    <Notebook mensagens={notebook} mesa={mesa} />
                </div>

                <div className="c26-lugar-monitor">
                    <div className="c26-monitor">
                        <span className="c26-barra-de-luz" aria-hidden="true" />
                        <div className="c26-monitor-tela">
                            <Chat mensagens={chat} deFora={comRespostas.filter((m) => m.etapa !== null && m.de.id !== 'voce' && superficieDe(m) !== 'chat')} canal={canal} mesa={mesa} hora={hora} />
                        </div>
                    </div>
                    <span className="c26-pe-do-monitor" aria-hidden="true" />
                </div>

                <div className="c26-lugar-celular">
                    <div className="c26-parede c26-parede-direita" aria-hidden="true">
                        <Relogio hora={hora} />
                        <div className="c26-estante">
                            <Planta />
                            <Prateleira />
                        </div>
                    </div>
                    <Celular mensagens={celular} mesa={mesa} hora={hora} aberto={celularAberto} vibrando={vibrando} onAbrirCelular={setCelularAberto} />
                </div>
            </div>

            <div className="c26-tampo" aria-hidden="true">
                <Caneca fumaca={!reduzirMovimento} />
                <Teclado />
                <Fones />
            </div>
            </div>

            {/* Fora da mesa (portal): a mesa rola e é contêiner, então um "fixed" dentro dela não ficaria na tela. */}
            {anexoAberto &&
                createPortal(
                    <div className="c26-camada" data-epoca="2026" data-reduzir={reduzirMovimento ? '' : undefined}>
                        <VisualizadorDeAnexo
                            anexo={anexoAberto}
                            onFechar={() => {
                                setAnexo(null);
                                quemAbriuOAnexo.current?.focus();
                            }}
                        />
                    </div>,
                    document.body,
                )}
        </div>
    );
}
