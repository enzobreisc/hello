import { afterEach, describe, expect, it, vi } from 'vitest';

import { acordar } from '../../entrada/acordar.js';
import html from '../../entrada/index.html?raw';
import workflowEntrada from '../../.github/workflows/entrada.yml?raw';

afterEach(() => vi.useRealTimers());

describe('entrada estática: acordar o servidor', () => {
    it('pinga /saude até o servidor responder e avisa quando demora', async () => {
        vi.useFakeTimers();
        const buscar = vi
            .fn<typeof fetch>()
            .mockRejectedValueOnce(new TypeError('dormindo'))
            .mockResolvedValueOnce(new Response(null, { status: 503 }))
            .mockResolvedValueOnce(new Response(null, { status: 204 }));
        const estados: string[] = [];
        const p = acordar({ servidor: 'https://x.test', buscar, intervaloMs: 1000, demoraMs: 500, aoMudar: (e) => estados.push(e) });
        await vi.advanceTimersByTimeAsync(5000);
        expect(await p).toBe(true);
        expect(buscar).toHaveBeenCalledTimes(3);
        expect(buscar.mock.calls[0][0]).toBe('https://x.test/saude');
        expect(estados).toEqual(['tentando', 'demorando']);
    });

    it('para quando o jogador volta ao menu', async () => {
        vi.useFakeTimers();
        const ctl = new AbortController();
        const buscar = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('dormindo'));
        const p = acordar({ buscar, intervaloMs: 1000, sinal: ctl.signal });
        await vi.advanceTimersByTimeAsync(2500);
        ctl.abort();
        await vi.advanceTimersByTimeAsync(1000);
        expect(await p).toBe(false);
    });
});

describe('entrada estática: página e workflows', () => {
    it('tem menu, aviso em pt-BR com role=status e o link do jogo', () => {
        expect(html).toContain('<html lang="pt-BR">');
        expect(html).toMatch(/id="aviso" role="status"/);
        expect(html).toContain('Acordando o servidor. Leva cerca de 25 segundos.');
        expect(html).toContain('https://hello-mlfb.onrender.com/spec');
        expect(html).toContain('https://github.com/enzobreisc/hello');
        expect(html).toContain('prefers-reduced-motion');
    });

    it('não carrega nada de terceiros', () => {
        expect(html).not.toMatch(/(?:src|href)="https?:\/\/(?!hello-mlfb\.onrender\.com|github\.com\/enzobreisc)/);
    });

    it('o servidor acorda quando a página abre, sem ping agendado', () => {
        // O ping de 10 em 10 minutos (manter-acordado.yml) foi removido: gastava ~744 das 750 horas do Render
        // para um jogo de portfólio. Quem acorda o servidor é a própria página de entrada, ao abrir.
        expect(Object.keys(import.meta.glob('../../.github/workflows/manter-acordado.yml'))).toHaveLength(0);
        expect(html).toContain('pingar(() => {});');
    });

    it('abre o jogo pela introdução, a primeira cena da entrada (e não pela abertura de 1985)', () => {
        expect(html).toContain('const destino = `${SERVIDOR}/introducao`;');
        expect(html).toContain('href="https://hello-mlfb.onrender.com/introducao"');
        expect(html).not.toMatch(/onrender\.com\/abertura/);
    });

    it('mostra o estado do servidor no menu e uma espera viva na abertura', () => {
        expect(html).toMatch(/id="estado"[^>]*role="status"/);
        expect(html).toContain('Servidor acordando');
        expect(html).toContain('Servidor pronto');
        expect(html).toContain('ACORDANDO O SERVIDOR');
        expect(html).toContain('SERVIDOR ACORDADO');
    });

    it('o workflow do Pages publica só a pasta entrada/', () => {
        const y = workflowEntrada;
        expect(y).toContain('path: entrada');
        expect(y).toContain('actions/deploy-pages');
    });
});
