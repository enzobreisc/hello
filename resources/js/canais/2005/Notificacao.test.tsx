import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Notificacao } from './Notificacao';

afterEach(() => {
    vi.useRealTimers();
});

describe('Notificacao (balão da bandeja)', () => {
    it('mostra título e texto, abre no clique e fecha no x', () => {
        const onAbrir = vi.fn();
        const onFechar = vi.fn();
        render(
            <Notificacao
                programa="correio"
                titulo="Novo e-mail de Dona Marlene"
                texto="Pedidos no banco"
                reduzirMovimento={false}
                onAbrir={onAbrir}
                onFechar={onFechar}
            />,
        );
        expect(screen.getByRole('status')).toHaveTextContent('Novo e-mail de Dona Marlene');
        fireEvent.click(screen.getByRole('button', { name: /Pedidos no banco/ }));
        expect(onAbrir).toHaveBeenCalledOnce();
        fireEvent.click(screen.getByRole('button', { name: 'Fechar o aviso' }));
        expect(onFechar).toHaveBeenCalledOnce();
    });

    it('some sozinho depois do tempo, e não some com duração 0', () => {
        vi.useFakeTimers();
        const onFechar = vi.fn();
        const { rerender } = render(
            <Notificacao programa="papo" titulo="t" texto="x" reduzirMovimento={false} duracao={3000} onAbrir={() => {}} onFechar={onFechar} />,
        );
        act(() => vi.advanceTimersByTime(2999));
        expect(onFechar).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(1));
        expect(onFechar).toHaveBeenCalledOnce();

        const parado = vi.fn();
        rerender(<Notificacao programa="papo" titulo="t" texto="x" reduzirMovimento={false} duracao={0} onAbrir={() => {}} onFechar={parado} />);
        act(() => vi.advanceTimersByTime(60000));
        expect(parado).not.toHaveBeenCalled();
    });

    it('um render do pai não reinicia a contagem', () => {
        vi.useFakeTimers();
        const fechou = vi.fn();
        const balao = () => (
            <Notificacao programa="correio" titulo="t" texto="x" reduzirMovimento={false} onAbrir={() => {}} onFechar={() => fechou()} />
        );
        const { rerender } = render(balao());
        for (let i = 0; i < 8; i++) {
            act(() => vi.advanceTimersByTime(1000));
            rerender(balao());
        }
        expect(fechou).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(1000));
        expect(fechou).toHaveBeenCalledOnce();
    });

    it('troca a subida por fade com movimento reduzido', () => {
        const { rerender } = render(
            <Notificacao programa="celular" titulo="t" texto="x" reduzirMovimento={false} onAbrir={() => {}} onFechar={() => {}} />,
        );
        expect(screen.getByRole('status')).toHaveClass('c5-balao--sobe');
        rerender(<Notificacao programa="celular" titulo="t" texto="x" reduzirMovimento onAbrir={() => {}} onFechar={() => {}} />);
        expect(screen.getByRole('status')).toHaveClass('c5-balao--fade');
        expect(screen.getByRole('status')).not.toHaveClass('c5-balao--sobe');
    });
});
