import { useCallback, useEffect, useRef } from 'react';

import type { EstadoParaSalvar } from './Dialogo';

const ESPERA_MS = 1200;

function tokenXsrf(): string {
    const m = /(?:^|; )XSRF-TOKEN=([^;]*)/.exec(typeof document === 'undefined' ? '' : document.cookie);
    return m ? decodeURIComponent(m[1]) : '';
}

/**
 * Grava no servidor onde o jogador parou em um roteiro. Escolhas e fim vão na hora; o resto,
 * com espera, para um roteiro de 60 nós não virar 60 requisições. Falha de rede é silenciosa:
 * o diálogo continua e o próximo envio leva o estado inteiro.
 */
export function useProgresso(roteiroId: string, habilitado: boolean) {
    const pendente = useRef<EstadoParaSalvar | null>(null);
    const ultimo = useRef<EstadoParaSalvar | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    const enviar = useCallback(
        (estado: EstadoParaSalvar) => {
            if (!habilitado) {
                return;
            }
            void fetch(`/roteiros/${encodeURIComponent(roteiroId)}/progresso`, {
                method: 'POST',
                credentials: 'same-origin',
                keepalive: true,
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': tokenXsrf(),
                },
                body: JSON.stringify(estado),
            }).catch(() => undefined);
        },
        [roteiroId, habilitado],
    );

    const descarregar = useCallback(() => {
        clearTimeout(timer.current);
        if (pendente.current) {
            enviar(pendente.current);
            pendente.current = null;
        }
    }, [enviar]);

    const salvar = useCallback(
        (estado: EstadoParaSalvar) => {
            if (!habilitado) {
                return;
            }
            const antes = ultimo.current;
            ultimo.current = estado;
            if (antes === null) {
                // Primeiro estado é o ponto de partida (ou o que já estava salvo): nada a gravar ainda.
                if (!estado.concluido && estado.escolhas.length === 0) {
                    return;
                }
            }
            pendente.current = estado;
            const urgente = estado.concluido || estado.escolhas.length !== (antes?.escolhas.length ?? 0);
            if (urgente) {
                descarregar();
                return;
            }
            clearTimeout(timer.current);
            timer.current = setTimeout(descarregar, ESPERA_MS);
        },
        [habilitado, descarregar],
    );

    // Ao sair da página, o que estava esperando vai embora.
    useEffect(() => descarregar, [descarregar]);

    return { salvar, descarregar };
}
