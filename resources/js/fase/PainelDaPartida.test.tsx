import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fluxo, sse } from './apoioDeTestes';
import PainelDaPartida from './PainelDaPartida';
import { usePartida } from './usePartida';

function movimento(reduzir: boolean) {
    vi.stubGlobal('matchMedia', (consulta: string) => ({
        matches: reduzir && consulta.includes('reduce'),
        media: consulta,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
    }));
}

const gravada = [
    sse('inicio', { origem: 'gravada', modelo: 'openai/gpt-oss-120b', cenario: 'incidente-login', passos_max: 6, gravado_em: '2026-12-22' }),
    sse('aviso', { codigo: 'sem_chave', mensagem: 'O agente ao vivo não está configurado neste servidor. Você está vendo uma execução gravada: o pedido digitado não foi usado.' }),
    sse('passo', { n: 1 }),
    sse('texto', { n: 1, texto: 'Vou ler o arquivo do login.' }),
    sse('ferramenta', { n: 1, nome: 'ler_arquivo', argumentos: { caminho: 'src/auth/entrar.ts' } }),
    sse('resultado', { n: 1, nome: 'ler_arquivo', permitida: true, texto: '<<<DADO k>>> function entrar <<<FIM k>>>', motivo: null }),
    sse('passo', { n: 2 }),
    sse('texto', { n: 2, texto: 'Troquei por usuario.trim().' }),
    sse('fim', { origem: 'gravada', modelo: 'openai/gpt-oss-120b', passos: 2, tokens_entrada: 900, tokens_saida: 100, estado: 'concluida', relato: 'Troquei por usuario.trim().', custo: 0, cota: { usados: 0, limite: 24, global_usados: 3, global_limite: 100 } }),
];

function responder(corpo: ReadableStream<Uint8Array>, status = 200) {
    return new Response(corpo, { status, headers: { 'Content-Type': 'text/event-stream' } });
}

beforeEach(() => movimento(true));
afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('PainelDaPartida', () => {
    it('mostra a partida gravada: aviso, passos, ferramenta, tokens e cota', async () => {
        const espiao = vi.spyOn(globalThis, 'fetch').mockResolvedValue(responder(fluxo(gravada)));
        render(<PainelDaPartida logado />);

        fireEvent.click(screen.getByRole('button', { name: 'Ver o agente trabalhar' }));

        expect(await screen.findByText(/Você está vendo uma execução gravada/)).toBeInTheDocument();
        expect(await screen.findByText('ler_arquivo')).toBeInTheDocument();
        expect(await screen.findByText(/Cota de hoje: 0 de 24 pedidos seus · 3 de 100 de todo mundo \(uma gravação não gasta cota\)/)).toBeInTheDocument();
        expect(screen.getByText(/2 de 6 passos · 1\.000 de 10\.000 tokens · custo US\$ 0,0000/)).toBeInTheDocument();
        expect(screen.getByText(/respondeu/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Rodar de novo' })).toBeEnabled();
        expect(JSON.parse(String(espiao.mock.calls[0][1]?.body))).toEqual({});
    });

    it('manda o pedido digitado', async () => {
        const espiao = vi.spyOn(globalThis, 'fetch').mockResolvedValue(responder(fluxo(gravada)));
        render(<PainelDaPartida logado />);

        fireEvent.change(screen.getByLabelText(/Pedido ao agente/), { target: { value: '  conserte o login  ' } });
        fireEvent.click(screen.getByRole('button', { name: 'Ver o agente trabalhar' }));

        await screen.findByText(/respondeu/);
        expect(JSON.parse(String(espiao.mock.calls[0][1]?.body))).toEqual({ pedido: 'conserte o login' });
    });

    it('sem sessão, o botão fica desligado e explica', () => {
        render(<PainelDaPartida logado={false} />);
        expect(screen.getByRole('button', { name: 'Ver o agente trabalhar' })).toBeDisabled();
        expect(screen.getByText('Entre como visitante para ver o agente trabalhar.')).toBeInTheDocument();
    });

    it('parar cancela a requisição e deixa o que já apareceu', async () => {
        let sinal: AbortSignal | null | undefined;
        vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => {
            sinal = init?.signal;
            const codificador = new TextEncoder();
            // O servidor manda o começo e segue "pensando": o corpo não fecha.
            return Promise.resolve(
                responder(
                    new ReadableStream({
                        start(c) {
                            c.enqueue(codificador.encode(gravada.slice(0, 4).join('')));
                            sinal?.addEventListener('abort', () => c.error(new DOMException('abortado', 'AbortError')));
                        },
                    }),
                ),
            );
        });
        render(<PainelDaPartida logado />);

        fireEvent.click(screen.getByRole('button', { name: 'Ver o agente trabalhar' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Parar' }));

        await waitFor(() => expect(sinal?.aborted).toBe(true));
        expect(await screen.findByText(/Você parou o agente/)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Parar' })).not.toBeInTheDocument();
        expect(screen.getByText(/Você está vendo uma execução gravada/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Rodar de novo' })).toBeEnabled();
    });

    it('um evento de erro vira aviso de erro e mantém os passos', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            responder(fluxo([gravada[0], gravada[2], gravada[3], sse('erro', { mensagem: 'O provedor de IA devolveu um erro.' }), sse('fim', { origem: 'ao_vivo', passos: 1, tokens_entrada: 10, tokens_saida: 0, estado: 'erro', relato: '' })])),
        );
        render(<PainelDaPartida logado />);

        fireEvent.click(screen.getByRole('button', { name: 'Ver o agente trabalhar' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('O provedor de IA devolveu um erro.');
        expect(screen.getByText('Vou ler o arquivo do login.')).toBeInTheDocument();
    });

    it('limite por minuto (429) mostra a espera e segura o botão', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': '9' } }));
        render(<PainelDaPartida logado />);

        fireEvent.click(screen.getByRole('button', { name: 'Ver o agente trabalhar' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Espere 9 s');
        expect(screen.getByRole('button', { name: 'Espere 9 s' })).toBeDisabled();
    });

    it('falha de rede e sessão expirada têm mensagem própria', async () => {
        const espiao = vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('x'));
        render(<PainelDaPartida logado />);
        fireEvent.click(screen.getByRole('button', { name: 'Ver o agente trabalhar' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Sem conexão com o servidor');

        espiao.mockResolvedValueOnce(new Response('{}', { status: 419, headers: { 'Content-Type': 'application/json' } }));
        fireEvent.click(screen.getByRole('button', { name: 'Rodar de novo' }));
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Sua sessão expirou'));
    });

    it('a conexão que fecha antes do fim vira erro', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(responder(fluxo(gravada.slice(0, 4))));
        render(<PainelDaPartida logado />);

        fireEvent.click(screen.getByRole('button', { name: 'Ver o agente trabalhar' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('acabou antes do fim da partida');
    });
});

describe('usePartida', () => {
    it('solta a gravação aos poucos quando o movimento é permitido', async () => {
        movimento(false);
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(responder(fluxo(gravada)));
        const { result } = renderHook(() => usePartida(25));

        await act(async () => {
            void result.current.iniciar();
        });
        await waitFor(() => expect(result.current.execucao?.gravada).toBe(true));

        // O servidor mandou tudo de uma vez, mas a tela ainda não mostra o fim.
        expect(result.current.situacao).toBe('rodando');
        expect(result.current.execucao?.concluida).toBeUndefined();

        await waitFor(() => expect(result.current.situacao).toBe('concluida'), { timeout: 2000 });
        expect(result.current.execucao?.passos.map((p) => p.tipo)).toEqual(['pensamento', 'ferramenta', 'resposta']);
    });

    it('com "reduzir movimento" mostra tudo sem pausa', async () => {
        movimento(true);
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(responder(fluxo(gravada)));
        const { result } = renderHook(() => usePartida(60_000));

        await act(async () => {
            await result.current.iniciar();
        });

        expect(result.current.situacao).toBe('concluida');
    });

    it('sair da tela aborta a requisição', async () => {
        let sinal: AbortSignal | null | undefined;
        vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => {
            sinal = init?.signal;
            return new Promise(() => undefined);
        });
        const { result, unmount } = renderHook(() => usePartida(0));

        await act(async () => {
            void result.current.iniciar();
        });
        unmount();

        expect(sinal?.aborted).toBe(true);
    });

    it('não abre duas partidas ao mesmo tempo', async () => {
        const espiao = vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise(() => undefined));
        const { result } = renderHook(() => usePartida(0));

        await act(async () => {
            void result.current.iniciar();
        });
        await act(async () => {
            void result.current.iniciar();
        });

        expect(espiao).toHaveBeenCalledTimes(1);
    });
});
