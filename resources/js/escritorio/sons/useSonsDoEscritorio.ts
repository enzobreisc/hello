import { useEffect, useRef } from 'react';

import { useReduzirMovimento } from '../../tema/useReduzirMovimento';
import { emitirSom } from './emissor';

export interface EntradaDosSons {
    /** Mensagens não lidas da mesa: quando sobe, o aviso da época soa. */
    naoLidas: number;
    /** A porta da viagem acabou de destravar. */
    liberada: boolean;
    /** O escritório está à vista (as teclas só soam então). */
    ativo: boolean;
}

function digitando(alvo: EventTarget | null): boolean {
    const el = alvo as HTMLElement | null;
    if (!el || typeof el.closest !== 'function') return false;
    return el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.closest('.cm-editor') !== null;
}

/**
 * Faz o escritório soar: o aviso da época quando chega mensagem nova (e uma vez ao entrar, se já há não lidas),
 * a porta quando destrava e a tecla nos atalhos 1 a 9. Mudo por padrão; os selos aparecem de qualquer jeito.
 */
export function useSonsDoEscritorio(ano: number, { naoLidas, liberada, ativo }: EntradaDosSons) {
    const reduzir = useReduzirMovimento();
    const curto = useRef(reduzir);
    curto.current = reduzir;
    const antesLidas = useRef(0);
    const antesPorta = useRef(liberada);

    useEffect(() => {
        if (ativo && naoLidas > antesLidas.current) emitirSom(ano, 'aviso', { curto: curto.current });
        antesLidas.current = naoLidas;
    }, [ano, naoLidas, ativo]);

    useEffect(() => {
        if (liberada && !antesPorta.current) emitirSom(ano, 'porta', { curto: curto.current });
        antesPorta.current = liberada;
    }, [ano, liberada]);

    useEffect(() => {
        if (!ativo) return;
        const aoTecla = (e: KeyboardEvent) => {
            if (e.altKey || e.ctrlKey || e.metaKey || digitando(e.target) || !/^[1-9]$/.test(e.key)) return;
            emitirSom(ano, 'tecla', { curto: curto.current });
        };
        window.addEventListener('keydown', aoTecla);
        return () => window.removeEventListener('keydown', aoTecla);
    }, [ano, ativo]);
}
