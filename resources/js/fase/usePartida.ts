import { useCallback, useEffect, useRef, useState } from 'react';

import { useReduzirMovimento } from '../tema/useReduzirMovimento';
import type { ExecucaoDoAgente } from '../tipos';
import { FalhaDeApi } from './api';
import { abrirPartida, aplicarEvento, execucaoVazia, lerEventos } from './partida';
import type { EventoDePartida } from './partida';

export type SituacaoDaPartida = 'parada' | 'rodando' | 'concluida' | 'erro' | 'cancelada';

/** Pausa entre os eventos de uma execução gravada, para ela parecer ao vivo. Zero com "reduzir movimento". */
export const RITMO_DA_GRAVACAO_MS = 450;

export interface Partida {
    execucao: ExecucaoDoAgente | null;
    situacao: SituacaoDaPartida;
    /** Falha ou cancelamento, em português; nulo quando está tudo bem. */
    mensagem: string | null;
    /** Segundos até poder pedir de novo (limite por minuto do servidor). */
    espera: number;
    iniciar: (pedido?: string) => Promise<void>;
    cancelar: () => void;
}

/**
 * A partida do agente: abre `POST /agentes/partida`, lê os eventos aos poucos e mantém a execução da tela.
 * Uma execução gravada chega de uma vez só, então ela é solta com uma pausa entre os eventos (e sem pausa
 * quando o sistema pede menos movimento). Sair da tela ou cancelar aborta a requisição.
 */
export function usePartida(ritmoMs: number = RITMO_DA_GRAVACAO_MS): Partida {
    const reduzir = useReduzirMovimento();
    const [execucao, setExecucao] = useState<ExecucaoDoAgente | null>(null);
    const [situacao, setSituacao] = useState<SituacaoDaPartida>('parada');
    const situacaoRef = useRef<SituacaoDaPartida>('parada');
    const situacaoAgora = (): SituacaoDaPartida => situacaoRef.current;
    const mudar = useCallback((s: SituacaoDaPartida) => {
        situacaoRef.current = s;
        setSituacao(s);
    }, []);
    const [mensagem, setMensagem] = useState<string | null>(null);
    const [espera, setEspera] = useState(0);

    const controlador = useRef<AbortController | null>(null);
    const fila = useRef<EventoDePartida[]>([]);
    const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);
    const gravada = useRef(false);
    const ativa = useRef(0);
    const reduzirRef = useRef(reduzir);
    reduzirRef.current = reduzir;

    const limpar = useCallback(() => {
        if (relogio.current !== null) clearTimeout(relogio.current);
        relogio.current = null;
        fila.current = [];
    }, []);

    useEffect(
        () => () => {
            ativa.current += 1;
            controlador.current?.abort();
            limpar();
        },
        [limpar],
    );

    // Contagem do limite por minuto.
    useEffect(() => {
        if (espera <= 0) return;
        const t = setTimeout(() => setEspera((s) => Math.max(0, s - 1)), 1000);
        return () => clearTimeout(t);
    }, [espera]);

    const aplicar = useCallback((e: EventoDePartida) => {
        if (e.tipo === 'inicio') gravada.current = e.dados.origem === 'gravada';
        setExecucao((atual) => aplicarEvento(atual ?? execucaoVazia, e));
        if (e.tipo === 'erro') {
            setMensagem(typeof e.dados.mensagem === 'string' ? e.dados.mensagem : 'A partida falhou.');
            mudar('erro');
        } else if (e.tipo === 'fim') {
            mudar(situacaoRef.current === 'erro' || e.dados.estado === 'erro' ? 'erro' : 'concluida');
        }
    }, [mudar]);

    const drenar = useCallback(
        (rodada: number) => {
            if (relogio.current !== null || fila.current.length === 0) return;
            relogio.current = setTimeout(() => {
                relogio.current = null;
                if (rodada !== ativa.current) return;
                const proximo = fila.current.shift();
                if (proximo) aplicar(proximo);
                drenar(rodada);
            }, ritmoMs);
        },
        [aplicar, ritmoMs],
    );

    const receber = useCallback(
        (e: EventoDePartida, rodada: number) => {
            if (rodada !== ativa.current) return;
            const compasso = gravada.current && !reduzirRef.current && ritmoMs > 0;
            if (!compasso && fila.current.length === 0) {
                aplicar(e);
                return;
            }
            fila.current.push(e);
            drenar(rodada);
        },
        [aplicar, drenar, ritmoMs],
    );

    const cancelar = useCallback(() => {
        ativa.current += 1;
        controlador.current?.abort();
        limpar();
        if (situacaoRef.current === 'rodando') {
            setMensagem('Você parou o agente. O que ele já fez continua na tela.');
            mudar('cancelada');
        }
    }, [limpar, mudar]);

    const iniciar = useCallback(
        async (pedido?: string) => {
            if (situacaoRef.current === 'rodando' || espera > 0) return;
            controlador.current?.abort();
            limpar();
            const rodada = ++ativa.current;
            const meu = new AbortController();
            controlador.current = meu;
            gravada.current = false;
            setExecucao({ passos: [] });
            setMensagem(null);
            mudar('rodando');

            const texto = pedido?.trim() ?? '';
            try {
                const corpo = await abrirPartida(texto === '' ? {} : { pedido: texto }, meu.signal);
                await lerEventos(corpo, (e) => receber(e, rodada));
                // O fluxo acabou: espera a fila de uma gravação esvaziar antes de julgar o fim.
                while (rodada === ativa.current && (fila.current.length > 0 || relogio.current !== null)) {
                    await new Promise((r) => setTimeout(r, Math.max(20, ritmoMs / 4)));
                }
                if (rodada !== ativa.current) return;
                if (situacaoAgora() === 'rodando') {
                    setMensagem('A conexão com o agente acabou antes do fim da partida. Tente de novo.');
                    mudar('erro');
                }
            } catch (erro) {
                if (rodada !== ativa.current || (erro instanceof DOMException && erro.name === 'AbortError')) return;
                limpar();
                if (erro instanceof FalhaDeApi) {
                    setMensagem(erro.message);
                    if (erro.tipo === 'limite' && erro.esperar) setEspera(erro.esperar);
                } else {
                    setMensagem('A partida falhou. Tente de novo.');
                }
                mudar('erro');
            }
        },
        [espera, limpar, mudar, receber, ritmoMs],
    );

    return { execucao, situacao, mensagem, espera, iniciar, cancelar };
}
