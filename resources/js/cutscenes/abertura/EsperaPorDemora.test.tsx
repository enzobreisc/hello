import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ouvintes: Record<string, () => void> = {};
vi.mock('@inertiajs/react', () => ({
    router: {
        on: (evento: string, f: () => void) => {
            ouvintes[evento] = f;
            return () => {
                delete ouvintes[evento];
            };
        },
    },
}));

import EsperaPorDemora from './EsperaPorDemora';

let responder: (ok?: boolean) => void;
let chamadas: string[];

function pingPendente() {
    chamadas = [];
    return vi.fn((url: string) => {
        chamadas.push(url);
        return new Promise<Response>((resolve) => {
            responder = (ok = true) => resolve(new Response(null, { status: ok ? 204 : 503 }));
        });
    });
}

const avancar = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const espera = () => screen.queryByRole('status', { name: 'Aguardando o servidor' });

beforeEach(() => {
    vi.useFakeTimers();
});
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('tela de espera do servidor', () => {
    it('não aparece quando o servidor responde rápido', async () => {
        vi.stubGlobal('fetch', pingPendente());
        render(<EsperaPorDemora reduzirMovimento={false} />);
        expect(chamadas).toEqual(['/saude']);

        await avancar(300);
        await act(async () => responder());
        await avancar(5000);
        expect(espera()).toBeNull();
    });

    it('aparece quando o /saude demora (cold start), mostra o PC contando a memória e some quando a resposta chega', async () => {
        vi.stubGlobal('fetch', pingPendente());
        render(<EsperaPorDemora reduzirMovimento={false} />);

        await avancar(1300);
        expect(espera()).not.toBeNull();
        expect(screen.getByText(/Ligando o servidor/)).toBeInTheDocument();

        await act(async () => responder());
        await avancar(0);
        expect(screen.getByText('Pronto.')).toBeInTheDocument();

        await avancar(1000);
        expect(espera()).toBeNull();
    });

    it('insiste no ping, de tempos em tempos, enquanto o servidor não responde', async () => {
        const f = vi.fn(() => Promise.resolve(new Response(null, { status: 503 })));
        vi.stubGlobal('fetch', f);
        render(<EsperaPorDemora reduzirMovimento tentarDeNovoMs={1000} />);

        await avancar(1300);
        expect(espera()).not.toBeNull();
        const antes = f.mock.calls.length;
        await avancar(3000);
        expect(f.mock.calls.length).toBeGreaterThan(antes);
        expect(espera()).not.toBeNull();
    });

    it('mostra a espera quando uma visita do Inertia demora, e some quando ela termina', async () => {
        vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(null, { status: 204 }))));
        render(<EsperaPorDemora reduzirMovimento={false} />);
        await avancar(10);

        act(() => ouvintes.start());
        await avancar(500);
        expect(espera()).toBeNull(); // resposta rápida nunca pisca a tela

        await avancar(900);
        expect(espera()).not.toBeNull();

        act(() => ouvintes.finish());
        await avancar(1000);
        expect(espera()).toBeNull();
    });

    it('uma visita rápida não mostra nada', async () => {
        vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(null, { status: 204 }))));
        render(<EsperaPorDemora reduzirMovimento={false} />);
        await avancar(10);

        act(() => ouvintes.start());
        await avancar(300);
        act(() => ouvintes.finish());
        await avancar(3000);
        expect(espera()).toBeNull();
    });

    it('com movimento reduzido a tela fica parada, sem contagem animada', async () => {
        vi.stubGlobal('fetch', pingPendente());
        render(<EsperaPorDemora reduzirMovimento />);
        await avancar(1300);
        expect(espera()).not.toBeNull();
        expect(screen.getByText('256K OK')).toBeInTheDocument();
    });
});
