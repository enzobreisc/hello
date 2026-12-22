import { useCallback, useEffect, useRef, useState } from 'react';

import { depuracao } from './depuracao';
import { RITMO_DA_IDA } from './ritmo';

export interface Ida {
    /** Segundos da linha do tempo da ida (a ida real dura `duracao / RITMO_DA_IDA`). */
    t: number;
    terminou: boolean;
    pular(): void;
}

/**
 * Relógio da animação de 'ida'. Chama `onFim` exatamente uma vez: ao chegar em `duracao`
 * ou ao pular (botão, Esc). Com movimento reduzido, para no quadro final e espera o jogador.
 */
export function useIda(duracao: number, reduzir: boolean, onFim: () => void): Ida {
    const [t, setT] = useState(() => (reduzir ? duracao : depuracao.inicio));
    const fimRef = useRef(onFim);
    const chamou = useRef(false);
    fimRef.current = onFim;

    const terminar = useCallback(() => {
        if (chamou.current) return;
        chamou.current = true;
        fimRef.current();
    }, []);

    useEffect(() => {
        if (reduzir) {
            setT(duracao);
            return;
        }
        let quadro = 0;
        let anterior = performance.now();
        let atual = depuracao.inicio;
        const passo = (agora: number) => {
            // dt limitado: aba escondida não faz a cena pular adiante.
            const dt = Math.min(0.1, (agora - anterior) / 1000);
            anterior = agora;
            if (!depuracao.congelar) atual += dt * depuracao.velocidade * RITMO_DA_IDA;
            if (atual >= duracao) {
                setT(duracao);
                terminar();
                return;
            }
            setT(atual);
            quadro = requestAnimationFrame(passo);
        };
        quadro = requestAnimationFrame(passo);
        return () => cancelAnimationFrame(quadro);
    }, [duracao, reduzir, terminar]);

    useEffect(() => {
        const tecla = (e: KeyboardEvent) => {
            if (e.key === 'Escape') terminar();
        };
        window.addEventListener('keydown', tecla);
        return () => window.removeEventListener('keydown', tecla);
    }, [terminar]);

    return { t, terminou: t >= duracao, pular: terminar };
}
