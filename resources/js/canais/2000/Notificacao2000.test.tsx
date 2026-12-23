import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { MENSAGENS_EXEMPLO } from './exemplos';
import Notificacao2000 from './Notificacao2000';

const [DEMANDA, PSIU, , SALA] = MENSAGENS_EXEMPLO;

describe('Aviso de mensagem nova (2000)', () => {
    it('o e-mail sobe da bandeja e abre a mensagem', () => {
        const onAbrir = vi.fn();
        render(<Notificacao2000 mensagem={DEMANDA} reduzirMovimento={false} onAbrir={onAbrir} />);
        const aviso = screen.getByRole('status');
        expect(aviso).toHaveTextContent('Carteiro');
        expect(aviso).toHaveTextContent('Você tem e-mail novo');
        expect(aviso).toHaveTextContent('Kelly, chefe da agência de sites · seg, 14 de agosto');
        expect(aviso).toHaveTextContent('Fale conosco do Dr. Fausto');
        expect(aviso).toHaveAttribute('data-chegada', 'sobe');
        fireEvent.click(screen.getByRole('button', { name: 'Ler o e-mail' }));
        expect(onAbrir).toHaveBeenCalledWith(DEMANDA.id);
        expect(screen.queryByRole('button', { name: 'Depois' })).toBeNull();
    });

    it('o Psiu diz quem chamou; o urgente sacode; a sala chama para a sala', () => {
        const { rerender } = render(<Notificacao2000 mensagem={PSIU} reduzirMovimento={false} onAbrir={() => {}} />);
        expect(screen.getByRole('status')).toHaveTextContent('Tico chamou você');
        expect(screen.getByRole('button', { name: 'Abrir a conversa' })).toBeInTheDocument();
        rerender(<Notificacao2000 mensagem={{ ...PSIU, urgencia: 'alta' }} reduzirMovimento={false} onAbrir={() => {}} />);
        expect(screen.getByRole('status')).toHaveAttribute('data-chegada', 'chacoalha');
        expect(screen.getByRole('status')).toHaveTextContent('Urgente');
        rerender(<Notificacao2000 mensagem={SALA} reduzirMovimento={false} onAbrir={() => {}} />);
        expect(screen.getByRole('status')).toHaveTextContent('Falaram em #agencia');
        expect(screen.getByRole('button', { name: 'Ir para a sala' })).toBeInTheDocument();
    });

    it('com menos movimento, só aparece; "Depois" fecha', () => {
        const onFechar = vi.fn();
        render(<Notificacao2000 mensagem={{ ...PSIU, urgencia: 'alta' }} reduzirMovimento onAbrir={() => {}} onFechar={onFechar} />);
        expect(screen.getByRole('status')).toHaveAttribute('data-chegada', 'fade');
        fireEvent.click(screen.getByRole('button', { name: 'Depois' }));
        expect(onFechar).toHaveBeenCalled();
    });
});
