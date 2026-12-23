import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { MENSAGENS_ASM1 } from './exemplos';
import Notificacao1985 from './Notificacao1985';

const [MEMO, BILHETE, , LIGACAO, LISTAGEM] = MENSAGENS_ASM1;

describe('Aviso de mensagem nova (1985)', () => {
    it('chama pelo papel certo e abre a mensagem', () => {
        const onAbrir = vi.fn();
        render(<Notificacao1985 mensagem={LIGACAO} reduzirMovimento={false} onAbrir={onAbrir} />);
        const aviso = screen.getByRole('status');
        expect(aviso).toHaveTextContent('O TELEFONE TOCA');
        expect(aviso).toHaveTextContent('Seu Tadeu, cliente, loja de componentes · 10:05');
        expect(aviso).toHaveAttribute('data-chegada', 'toque');
        fireEvent.click(screen.getByRole('button', { name: 'Atender' }));
        expect(onAbrir).toHaveBeenCalledWith(LIGACAO.id);
        expect(screen.queryByRole('button', { name: 'Depois' })).toBeNull();
    });

    it('memorando sai da impressora, bilhete cola, listagem urgente leva carimbo', () => {
        const { rerender } = render(<Notificacao1985 mensagem={MEMO} reduzirMovimento={false} onAbrir={() => {}} />);
        expect(screen.getByRole('status')).toHaveAttribute('data-chegada', 'impressora');
        expect(screen.getByRole('status')).toHaveTextContent('Soma das vendas da loja do Seu Tadeu');
        rerender(<Notificacao1985 mensagem={BILHETE} reduzirMovimento={false} onAbrir={() => {}} />);
        expect(screen.getByRole('status')).toHaveAttribute('data-chegada', 'cola');
        expect(screen.getByRole('button', { name: 'Ler o bilhete' })).toBeInTheDocument();
        rerender(<Notificacao1985 mensagem={LISTAGEM} reduzirMovimento={false} onAbrir={() => {}} />);
        expect(screen.getByRole('status')).toHaveTextContent('URGENTE');
    });

    it('com menos movimento, só aparece; "Depois" fecha', () => {
        const onFechar = vi.fn();
        render(<Notificacao1985 mensagem={LIGACAO} reduzirMovimento onAbrir={() => {}} onFechar={onFechar} />);
        expect(screen.getByRole('status')).toHaveAttribute('data-chegada', 'fade');
        fireEvent.click(screen.getByRole('button', { name: 'Depois' }));
        expect(onFechar).toHaveBeenCalled();
    });
});
