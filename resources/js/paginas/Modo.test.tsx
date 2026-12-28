import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CartaoDeModo } from '../tipos';
import Modo from './Modo';

const visit = vi.fn();

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    Link: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
    router: { post: vi.fn(), visit: (...a: unknown[]) => visit(...a) },
    usePage: () => ({ props: { jogador: { id: 1, nome: null, visitante: true } } }),
}));

const modos: CartaoDeModo[] = [
    { id: 'facil', nome: 'Fácil', para_quem: 'Para quem não lembra a linguagem.', multiplicador: 0.5, muda: ['Pistas grátis'] },
    { id: 'normal', nome: 'Normal', para_quem: 'O jogo como foi desenhado.', multiplicador: 1, muda: ['Pistas com custo'] },
    { id: 'dificil', nome: 'Difícil', para_quem: 'Para quem quer desafio.', multiplicador: 1.5, muda: ['Sem pistas'] },
];

afterEach(() => vi.restoreAllMocks());

describe('Tela de escolha do modo', () => {
    it('cada radio tem só o nome do modo, e a descrição (para quem e o que muda) vem separada', () => {
        render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
        const facil = screen.getByRole('radio', { name: 'Fácil' });
        expect(facil).toHaveAccessibleDescription(/Para quem não lembra a linguagem\..*Pistas grátis/);
        expect(screen.getByRole('radio', { name: 'Difícil' })).toBeInTheDocument();
    });

    it('mostra os três cartões com o que muda e o modo atual marcado', () => {
        render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
        expect(screen.getAllByRole('radio')).toHaveLength(3);
        expect(screen.getByRole('radio', { name: /Normal/ })).toBeChecked();
        expect(screen.getByText('Pistas grátis')).toBeInTheDocument();
        expect(screen.getByText('Sem pistas')).toBeInTheDocument();
        expect(screen.getByText('x0,5')).toBeInTheDocument();
    });

    it('mostra o topo com a marca e a navegação da conta', () => {
        render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
        expect(screen.getByRole('link', { name: /hello/ })).toHaveAttribute('href', '/');
        expect(screen.getByRole('navigation', { name: 'Conta' })).toBeInTheDocument();
    });

    it('deixa a ação de seguir como última faixa da tela, para ficar visível sem rolar', () => {
        const { container } = render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
        const barra = container.querySelector('.modo-acao');
        expect(barra).not.toBeNull();
        expect(barra?.parentElement).toHaveClass('modo-tela');
        expect(barra?.parentElement?.lastElementChild).toBe(barra);
        expect(screen.getByRole('button', { name: 'Começar no modo Normal' }).closest('.modo-acao')).toBe(barra);
    });

    it('guarda a escolha no servidor e só então abre a fase 1', async () => {
        const f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"modo":"facil"}', { status: 200, headers: { 'Content-Type': 'application/json' } }));
        render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
        fireEvent.click(screen.getByRole('radio', { name: /Fácil/ }));
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Começar no modo Fácil' })));
        expect(JSON.parse(String(f.mock.calls[0][1]?.body))).toEqual({ modo: 'facil' });
        expect(f.mock.calls[0][0]).toBe('/modo');
        expect(visit).toHaveBeenCalledWith('/fase/1');
    });

    it('se o servidor falha, mostra o erro e não segue', async () => {
        visit.mockReset();
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 500 }));
        render(<Modo modos={modos} atual="normal" primeiraFase={1} />);
        await act(async () => fireEvent.click(screen.getByRole('button', { name: /Começar/ })));
        expect(await screen.findByRole('alert')).toBeInTheDocument();
        expect(visit).not.toHaveBeenCalled();
    });
});
