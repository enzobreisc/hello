import { existsSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { acordar } from '../../entrada/acordar.js';
import html from '../../entrada/index.html?raw';
import workflowEntrada from '../../.github/workflows/entrada.yml?raw';
import workflowPing from '../../.github/workflows/manter-acordado.yml?raw';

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

    it('o workflow de ping roda a cada 10 minutos em /saude, sem segredo', () => {
        const y = workflowPing;
        expect(y).toContain("cron: '*/10 * * * *'");
        expect(y).toContain('https://hello-mlfb.onrender.com/saude');
        expect(y).not.toContain('secrets.');
    });

    it('o workflow do Pages publica só a pasta entrada/', () => {
        const y = workflowEntrada;
        expect(y).toContain('path: entrada');
        expect(y).toContain('actions/deploy-pages');
    });
});

describe('ícone e prévia dos links', () => {
    const arquivos = ['favicon.svg', 'favicon-32.png', 'favicon.ico', 'apple-touch-icon.png', 'hello-banner.png'];

    it('a página de entrada e o jogo apontam para o ícone e a imagem de prévia', () => {
        const blade = readFileSync('resources/views/app.blade.php', 'utf8');
        for (const pagina of [html, blade]) {
            expect(pagina).toContain('rel="icon"');
            expect(pagina).toContain('rel="apple-touch-icon"');
            expect(pagina).toContain('og:image');
        }
    });

    it('os arquivos existem e não estão vazios nas duas pastas publicadas', () => {
        for (const pasta of ['entrada', 'public']) {
            for (const a of arquivos) {
                expect(existsSync(`${pasta}/${a}`), `${pasta}/${a}`).toBe(true);
                expect(readFileSync(`${pasta}/${a}`).length, `${pasta}/${a}`).toBeGreaterThan(100);
            }
        }
    });
});
