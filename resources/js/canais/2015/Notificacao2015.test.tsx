import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { conversa } from './exemplos';
import Notificacao2015 from './Notificacao2015';

const [DEMANDA, E1, E2, E3] = conversa('js-1');
const URGENTE = conversa('js-5')[0];

describe('Aviso de mensagem nova (2015)', () => {
    it('diz de onde veio, por quem, e abre a mensagem', () => {
        const onAbrir = vi.fn();
        render(<Notificacao2015 mensagem={E1} reduzirMovimento={false} onAbrir={onAbrir} />);
        const aviso = screen.getByRole('status');
        expect(aviso).toHaveTextContent('Leo em #busca');
        expect(aviso).toHaveTextContent('dev front-end · 10:20');
        expect(aviso).toHaveAttribute('data-chegada', 'sobe');
        fireEvent.click(screen.getByRole('button', { name: 'Ver no chat' }));
        expect(onAbrir).toHaveBeenCalledWith(E1.id);
        expect(screen.queryByRole('button', { name: 'Depois' })).toBeNull();
    });

    it('e-mail mostra o assunto; cartão, o título; celular vibra', () => {
        const { rerender } = render(<Notificacao2015 mensagem={E2} reduzirMovimento={false} onAbrir={() => {}} />);
        expect(screen.getByRole('status')).toHaveTextContent('E-mail de Seu Armando');
        expect(screen.getByRole('status')).toHaveTextContent('Re: Busca dispara a cada letra');
        rerender(<Notificacao2015 mensagem={DEMANDA} reduzirMovimento={false} onAbrir={() => {}} />);
        expect(screen.getByRole('button', { name: 'Abrir o cartão' })).toBeInTheDocument();
        rerender(<Notificacao2015 mensagem={E3} reduzirMovimento={false} onAbrir={() => {}} />);
        expect(screen.getByRole('status')).toHaveAttribute('data-chegada', 'vibra');
        expect(screen.getByRole('status')).toHaveTextContent('Carol, no celular');
    });

    it('urgência leva a marca; com menos movimento, só aparece; "Depois" fecha', () => {
        const onFechar = vi.fn();
        render(<Notificacao2015 mensagem={URGENTE} reduzirMovimento onAbrir={() => {}} onFechar={onFechar} />);
        expect(screen.getByRole('status')).toHaveTextContent('urgente');
        expect(screen.getByRole('status')).toHaveAttribute('data-chegada', 'fade');
        fireEvent.click(screen.getByRole('button', { name: 'Depois' }));
        expect(onFechar).toHaveBeenCalled();
    });
});
