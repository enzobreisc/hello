import { useEffect, useState } from 'react';

import type { MensagemDeTarefa, Remetente } from '../tipos';
import { APP_DE_ALERTA, APP_DE_CHAT, APP_DE_EMAIL, APP_DO_CELULAR } from './elenco';
import { Avatar } from './pecas';
import { audioDe, superficieDe } from './superficie';
import type { Superficie } from './superficie';
import { previa } from './texto';
import './canal2026.css';

export interface NotificacaoProps {
    /** A mensagem que acabou de chegar; `null` esconde o aviso. */
    mensagem: MensagemDeTarefa | null;
    nomeDoJogador: string;
    reduzirMovimento: boolean;
    onAbrir(id: string): void;
    onDispensar?(): void;
    /** Quanto tempo o aviso fica na tela. Padrão: 6 s. */
    duracaoMs?: number;
}

const ORIGEM: Record<Superficie, string> = {
    chat: APP_DE_CHAT,
    celular: APP_DO_CELULAR,
    incidente: APP_DE_ALERTA,
    email: APP_DE_EMAIL,
};

/**
 * Aviso de mensagem nova, para quando a mesa não está à vista (o jogador está no editor).
 * Mensagem do celular mostra o aparelho vibrando; alerta usa a faixa coral. Só visual: nem som, nem vibração de verdade.
 */
export default function Notificacao({ mensagem, nomeDoJogador, reduzirMovimento, onAbrir, onDispensar, duracaoMs = 6000 }: NotificacaoProps) {
    const [visivel, setVisivel] = useState(mensagem !== null);

    useEffect(() => {
        setVisivel(mensagem !== null);
        if (!mensagem) return;
        const t = window.setTimeout(() => {
            setVisivel(false);
            onDispensar?.();
        }, duracaoMs);
        return () => window.clearTimeout(t);
    }, [mensagem?.id, duracaoMs]); // reinicia o tempo só quando chega outra mensagem

    if (!mensagem || !visivel || mensagem.de.id === 'voce') return null;
    const r = mensagem.de as Remetente;
    const sup = superficieDe(mensagem);
    const canal = sup === 'chat' ? `#${mensagem.tarefa.startsWith('md') ? 'incidente-login' : 'time-produto'}` : ORIGEM[sup];

    return (
        <div className="c26-aviso" data-epoca="2026" data-superficie={sup} data-urgencia={mensagem.urgencia} data-reduzir={reduzirMovimento ? '' : undefined} role="status" aria-live="polite">
            {sup === 'celular' ? (
                <span className="c26-aviso-celular" aria-hidden="true">
                    <i />
                </span>
            ) : (
                <Avatar id={r.id} nome={r.nome} cor={r.cor} tamanho={36} estado={null} />
            )}
            <div className="c26-aviso-texto">
                <p className="c26-aviso-origem">
                    {sup === 'celular' ? 'o celular vibrou · ' : ''}
                    {ORIGEM[sup]}
                    {sup === 'chat' ? ` · ${canal}` : ''} · {mensagem.hora}
                </p>
                <p className="c26-aviso-titulo">
                    <strong>{r.nome}</strong>
                    {mensagem.assunto ? `: ${mensagem.assunto}` : ''}
                </p>
                <p className="c26-aviso-previa">
                    {audioDe(mensagem) ? `Áudio (${audioDe(mensagem)?.tamanho}): ` : ''}
                    {previa(mensagem.corpo, nomeDoJogador, 110)}
                </p>
            </div>
            <div className="c26-aviso-acoes">
                <button
                    type="button"
                    className="c26-botao c26-botao-cheio"
                    onClick={() => {
                        setVisivel(false);
                        onAbrir(mensagem.id);
                    }}
                >
                    Abrir
                </button>
                <button
                    type="button"
                    className="c26-botao c26-botao-vazado"
                    onClick={() => {
                        setVisivel(false);
                        onDispensar?.();
                    }}
                >
                    Depois
                </button>
            </div>
        </div>
    );
}
