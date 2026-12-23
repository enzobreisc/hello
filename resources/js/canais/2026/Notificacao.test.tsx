import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LOCAIS as CONVERSAS } from './dev/fixtures';
import Notificacao from './Notificacao';

const [alerta, celular, , chat] = CONVERSAS['md-5'];

describe('Notificacao', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('sem mensagem não mostra nada', () => {
        const { container } = render(<Notificacao mensagem={null} nomeDoJogador="Ana" reduzirMovimento={false} onAbrir={vi.fn()} />);
        expect(container).toBeEmptyDOMElement();
    });

    it('mostra remetente, origem e prévia, e abre a mensagem', () => {
        const onAbrir = vi.fn();
        render(<Notificacao mensagem={chat} nomeDoJogador="Ana" reduzirMovimento={false} onAbrir={onAbrir} />);
        const aviso = screen.getByRole('status');
        expect(aviso).toHaveTextContent('mutirão · #incidentes · 17:48');
        expect(aviso).toHaveTextContent('Hello');
        expect(aviso).toHaveTextContent('abri o hello.md vazio');
        fireEvent.click(screen.getByRole('button', { name: 'Abrir' }));
        expect(onAbrir).toHaveBeenCalledWith(chat.id);
        expect(screen.queryByRole('status')).toBeNull();
    });

    it('celular diz que vibrou e mostra o aparelho', () => {
        const { container } = render(<Notificacao mensagem={celular} nomeDoJogador="Ana" reduzirMovimento={false} onAbrir={vi.fn()} />);
        expect(screen.getByRole('status')).toHaveTextContent('o celular vibrou · Recado');
        expect(screen.getByRole('status')).toHaveTextContent('Áudio (0:21): Tô parada');
        expect(container.querySelector('.c26-aviso-celular')).not.toBeNull();
    });

    it('alerta leva a urgência e o assunto', () => {
        render(<Notificacao mensagem={alerta} nomeDoJogador="Ana" reduzirMovimento onAbrir={vi.fn()} />);
        const aviso = screen.getByRole('status');
        expect(aviso).toHaveAttribute('data-urgencia', 'alta');
        expect(aviso).toHaveAttribute('data-reduzir');
        expect(aviso).toHaveTextContent('INC-2291');
        expect(aviso).toHaveTextContent('Login: 94% das tentativas falham');
    });

    it('some sozinho depois do tempo e avisa', () => {
        const onDispensar = vi.fn();
        render(<Notificacao mensagem={chat} nomeDoJogador="Ana" reduzirMovimento={false} onAbrir={vi.fn()} onDispensar={onDispensar} duracaoMs={3000} />);
        act(() => vi.advanceTimersByTime(3000));
        expect(screen.queryByRole('status')).toBeNull();
        expect(onDispensar).toHaveBeenCalled();
    });
});
