import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

/** Estado da tela de espera: some, mostra o PC contando a memória, ou mostra "Pronto." por um instante. */
export type EstadoDaEspera = 'oculta' | 'esperando' | 'pronta';

export interface OpcoesDaEspera {
    /** Quanto o servidor pode demorar antes de a tela de espera aparecer (respostas rápidas nunca a mostram). */
    atrasoMs?: number;
    /** De quanto em quanto tempo repetir o ping enquanto o servidor não responde. */
    tentarDeNovoMs?: number;
    /** Por quanto tempo o "Pronto." fica na tela antes de sumir. */
    prontoMs?: number;
    /** Aba voltou a ficar visível depois de tanto tempo parada: o servidor pode ter dormido, então pinga de novo. */
    ociosoMs?: number;
    /** Rota leve do Laravel (routes/web.php). */
    rota?: string;
}

/**
 * Detecta o cold start do plano gratuito (o Render dorme o servidor quando ninguém usa) e diz se a tela de
 * espera deve aparecer. Duas fontes:
 *
 * 1. Visitas do Inertia (clicar em "Jogar", terminar a abertura): se a resposta passa de `atrasoMs`, mostra.
 * 2. Um ping em `/saude` ao montar a página e quando a aba volta depois de muito tempo parada: se o ping
 *    passa de `atrasoMs`, mostra e repete o ping até o Laravel responder.
 *
 * O primeiro HTML de uma visita fria não passa por aqui: o React ainda nem carregou. Isto cobre a aba que já
 * estava aberta e as navegações dentro do jogo.
 */
export function useEsperaDoServidor({
    atrasoMs = 1200,
    tentarDeNovoMs = 3000,
    prontoMs = 700,
    ociosoMs = 5 * 60_000,
    rota = '/saude',
}: OpcoesDaEspera = {}): EstadoDaEspera {
    const [estado, setEstado] = useState<EstadoDaEspera>('oculta');
    const demorando = useRef({ visita: false, ping: false });
    const timers = useRef<{ visita?: number; ping?: number; pronto?: number }>({});

    useEffect(() => {
        let vivo = true;
        let ultimaResposta = Date.now();
        const t = timers.current;

        const atualizar = () => {
            if (!vivo) return;
            window.clearTimeout(t.pronto);
            if (demorando.current.visita || demorando.current.ping) {
                setEstado('esperando');
            } else {
                setEstado((atual) => {
                    if (atual !== 'esperando') return atual;
                    t.pronto = window.setTimeout(() => vivo && setEstado('oculta'), prontoMs);
                    return 'pronta';
                });
            }
        };

        // 1. visitas do Inertia
        const aoComecar = router.on('start', () => {
            window.clearTimeout(t.visita);
            t.visita = window.setTimeout(() => {
                demorando.current.visita = true;
                atualizar();
            }, atrasoMs);
        });
        const aoTerminar = router.on('finish', () => {
            window.clearTimeout(t.visita);
            ultimaResposta = Date.now();
            demorando.current.visita = false;
            atualizar();
        });

        // 2. ping leve
        let pingando = false;
        const pingar = async () => {
            if (pingando || typeof fetch !== 'function') return;
            pingando = true;
            window.clearTimeout(t.ping);
            t.ping = window.setTimeout(() => {
                demorando.current.ping = true;
                atualizar();
            }, atrasoMs);
            for (;;) {
                try {
                    const r = await fetch(rota, { cache: 'no-store', credentials: 'omit' });
                    if (r.ok) break;
                } catch {
                    /* ainda acordando, sem rede ou aba fechando: tenta de novo */
                }
                if (!vivo) return;
                await new Promise((ok) => window.setTimeout(ok, tentarDeNovoMs));
                if (!vivo) return;
            }
            pingando = false;
            window.clearTimeout(t.ping);
            ultimaResposta = Date.now();
            demorando.current.ping = false;
            atualizar();
        };
        void pingar();

        const aoVoltar = () => {
            if (document.visibilityState === 'visible' && Date.now() - ultimaResposta > ociosoMs) {
                void pingar();
            }
        };
        document.addEventListener('visibilitychange', aoVoltar);

        return () => {
            vivo = false;
            aoComecar();
            aoTerminar();
            document.removeEventListener('visibilitychange', aoVoltar);
            window.clearTimeout(t.visita);
            window.clearTimeout(t.ping);
            window.clearTimeout(t.pronto);
        };
    }, [atrasoMs, tentarDeNovoMs, prontoMs, ociosoMs, rota]);

    return estado;
}
