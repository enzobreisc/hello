import { router } from '@inertiajs/react';

import type { SituacaoDoEnvio } from './useJogo';

/** Carregando, erro de rede, limite de envios, correção indisponível e sessão expirada, sempre com o que fazer agora. */
export default function AvisoDeEnvio({ envio, espera, semJogador }: { envio: SituacaoDoEnvio; espera: number; semJogador: boolean }) {
    if (semJogador) {
        return (
            <p className="aviso aviso-info" role="status">
                Entre como visitante para enviar seu código.{' '}
                <button type="button" className="aviso-acao" onClick={() => router.post('/visitante', { volta: window.location.pathname }, { preserveState: true })}>
                    Entrar como visitante
                </button>
            </p>
        );
    }
    if (envio.tipo === 'enviando') {
        return (
            <p className="aviso aviso-info" role="status" aria-live="polite">
                <span className="girando" aria-hidden="true" /> Corrigindo… isto leva alguns segundos.
            </p>
        );
    }
    if (envio.tipo !== 'falha') {
        return espera > 0 ? (
            <p className="aviso aviso-alerta" role="status">
                Limite de envios: espere {espera} s.
            </p>
        ) : null;
    }
    const { falha } = envio;
    if (falha.tipo === 'indisponivel') {
        return (
            <p className="aviso aviso-info" role="status">
                <strong>Correção indisponível.</strong> {falha.message}
            </p>
        );
    }
    if (falha.tipo === 'sem_tentativas') {
        return (
            <p className="aviso aviso-alerta" role="alert">
                <strong>Acabaram as tentativas desta etapa.</strong> {falha.message}
            </p>
        );
    }
    if (falha.tipo === 'limite') {
        return (
            <p className="aviso aviso-alerta" role="alert">
                {espera > 0 ? `Muitos envios seguidos. Espere ${espera} s e tente de novo.` : 'Pode enviar de novo.'}
            </p>
        );
    }
    return (
        <p className="aviso aviso-erro" role="alert">
            {falha.message}
            {falha.tipo === 'sessao' && (
                <>
                    {' '}
                    <button type="button" className="aviso-acao" onClick={() => window.location.reload()}>
                        Recarregar
                    </button>
                </>
            )}
        </p>
    );
}
