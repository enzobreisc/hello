import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { NotificacaoProps } from '../../canais/tipos';
import AvisoDaMesa, { TEMPO_DO_AVISO } from './AvisoDaMesa';
import type { EstadoDaMesa } from './useMesa';

// Um aviso de época qualquer, sem tempo próprio: quem decide quando ele sai é a página.
vi.mock('../../canais/registro', () => ({
    canalDaEra: () => ({
        Notificacao: ({ mensagem, onAbrir }: NotificacaoProps) => (
            <button type="button" onClick={() => onAbrir(mensagem.id)}>
                Bilhete de {mensagem.de.nome}
            </button>
        ),
    }),
}));

function mesaCom(dispensarAviso = vi.fn()) {
    return {
        era: 1985,
        aviso: { id: 'm1', de: { id: 'dalva', nome: 'Dalva' }, corpo: 'oi' },
        abrirMesa: vi.fn(),
        dispensarAviso,
    } as unknown as EstadoDaMesa;
}

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('AvisoDaMesa', () => {
    it('sai sozinho depois de alguns segundos: fica no canto onde está a lista de tarefas', () => {
        vi.useFakeTimers();
        const dispensar = vi.fn();
        render(<AvisoDaMesa mesa={mesaCom(dispensar)} />);
        expect(screen.getByRole('button', { name: 'Bilhete de Dalva' })).toBeInTheDocument();
        act(() => vi.advanceTimersByTime(TEMPO_DO_AVISO - 1));
        expect(dispensar).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(1));
        expect(dispensar).toHaveBeenCalledOnce();
    });

    it('não sai enquanto o jogador está com o mouse ou o foco nele', () => {
        vi.useFakeTimers();
        const dispensar = vi.fn();
        const { container } = render(<AvisoDaMesa mesa={mesaCom(dispensar)} />);
        const canto = container.querySelector('.mesa-aviso') as HTMLElement;
        fireEvent.mouseEnter(canto);
        act(() => vi.advanceTimersByTime(TEMPO_DO_AVISO * 3));
        expect(dispensar).not.toHaveBeenCalled();
        fireEvent.mouseLeave(canto);
        fireEvent.focus(screen.getByRole('button', { name: 'Bilhete de Dalva' }));
        act(() => vi.advanceTimersByTime(TEMPO_DO_AVISO * 3));
        expect(dispensar).not.toHaveBeenCalled();
        fireEvent.blur(screen.getByRole('button', { name: 'Bilhete de Dalva' }));
        act(() => vi.advanceTimersByTime(TEMPO_DO_AVISO));
        expect(dispensar).toHaveBeenCalledOnce();
    });

    it('no celular, o selo concorda no singular: "Mesa · 1 nova"', () => {
        vi.stubGlobal(
            'matchMedia',
            vi.fn((consulta: string) => ({ matches: consulta.includes('max-width: 899px'), media: consulta, addEventListener() {}, removeEventListener() {} })),
        );
        const mesa = { ...mesaCom(), mensagens: [{ id: 'm1', de: { id: 'dalva', nome: 'Dalva' } }], lidas: new Set<string>() } as unknown as EstadoDaMesa;
        render(<AvisoDaMesa mesa={mesa} />);
        expect(screen.getByRole('button', { name: /Mesa · 1 nova/ })).toBeInTheDocument();
        expect(screen.queryByText(/1 novas/)).toBeNull();
    });
});
