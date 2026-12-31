import { useEffect, useMemo, useRef } from 'react';

import { enviarMarcos } from '../../conquistas/avisos';

/** O servidor aceita no máximo isto por lote (MarcosController::LOTE_MAXIMO) e o cliente respeita o intervalo. */
export const LOTE_MAXIMO = 20;
export const INTERVALO_MS = 20_000;

/** Forma de um id que o servidor aceita (Catalogo::FORMA). */
const FORMA = /^[a-z0-9-]{1,40}$/;

/** O id do JSON ("obj-xt") sem o prefixo, que é o que o catálogo do servidor guarda ("xt"). */
export function idDoServidor(idDoObjeto: string): string {
    return idDoObjeto.replace(/^obj-/, '');
}

export interface LoteDeMarcos {
    /** Anota que o jogador abriu o objeto. Ids fora da lista do servidor são ignorados. */
    marcar(idDoObjeto: string): void;
    /** Manda o que sobrou agora (ao sair da fase). Não espera a resposta. */
    descarregar(): void;
    /** Cancela o relógio. */
    parar(): void;
}

interface Opcoes {
    fase: number;
    /** Os ids que o servidor aceita nesta fase (a prop `marcaveis`). */
    aceitos: readonly string[];
    enviar?: (fase: number, objetos: string[], saindo: boolean) => void | Promise<void>;
    agora?: () => number;
    intervaloMs?: number;
}

/**
 * Junta os objetos visitados e manda em lote: no máximo um POST a cada 20 s (o primeiro sai logo, os seguintes esperam o
 * intervalo e vão juntos), com até 20 ids sem repetição, e o resto sai ao descarregar. Nunca bloqueia a interface:
 * `enviar` não é esperado, e erro dele é engolido. O cliente só diz o que visitou; quem concede conquista é o servidor.
 */
export function criarLoteDeMarcos({ fase, aceitos, enviar = (f, o, s) => enviarMarcos(f, o, s), agora = Date.now, intervaloMs = INTERVALO_MS }: Opcoes): LoteDeMarcos {
    const validos = new Set(aceitos.filter((id) => FORMA.test(id)));
    const fila: string[] = [];
    let ultimoEnvio = Number.NEGATIVE_INFINITY;
    let relogio: ReturnType<typeof setTimeout> | null = null;

    const despachar = (saindo: boolean) => {
        if (relogio !== null) {
            clearTimeout(relogio);
            relogio = null;
        }
        if (fila.length === 0) return;
        const lote = fila.splice(0, LOTE_MAXIMO);
        ultimoEnvio = agora();
        try {
            void Promise.resolve(enviar(fase, lote, saindo)).catch(() => undefined);
        } catch {
            /* falha em silêncio */
        }
        // O que passou do teto do lote espera o próximo intervalo (ou a saída, que repete até esvaziar).
        if (saindo) while (fila.length > 0) despachar(true);
        else agendar();
    };

    const agendar = () => {
        if (relogio !== null || fila.length === 0) return;
        const espera = Math.max(0, ultimoEnvio + intervaloMs - agora());
        relogio = setTimeout(() => {
            relogio = null;
            despachar(false);
        }, espera);
    };

    return {
        marcar(idDoObjeto) {
            const id = idDoServidor(idDoObjeto);
            if (!validos.has(id) || fila.includes(id)) return;
            fila.push(id);
            agendar();
        },
        descarregar: () => despachar(true),
        parar() {
            if (relogio !== null) clearTimeout(relogio);
            relogio = null;
        },
    };
}

/**
 * Liga o lote ao escritório: devolve `marcar`, e ao sair da fase (desmontar, fechar a aba ou esconder a página) descarrega
 * o que falta com `keepalive`. Sem `aceitos`, não marca nada.
 */
export function useMarcosDoEscritorio(fase: number, aceitos: readonly string[] | undefined): (idDoObjeto: string) => void {
    const chave = (aceitos ?? []).join(',');
    const lote = useMemo(() => criarLoteDeMarcos({ fase, aceitos: chave === '' ? [] : chave.split(',') }), [fase, chave]);
    const ref = useRef(lote);
    ref.current = lote;

    useEffect(() => {
        const sair = () => lote.descarregar();
        const aoEsconder = () => {
            if (document.visibilityState === 'hidden') sair();
        };
        window.addEventListener('pagehide', sair);
        document.addEventListener('visibilitychange', aoEsconder);
        return () => {
            window.removeEventListener('pagehide', sair);
            document.removeEventListener('visibilitychange', aoEsconder);
            sair();
            lote.parar();
        };
    }, [lote]);

    return useMemo(() => (id: string) => ref.current.marcar(id), []);
}
