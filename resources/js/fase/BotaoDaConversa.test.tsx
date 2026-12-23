import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { BotaoDaConversa, textoDeNaoLidas } from './Comum';

describe('Abrir a conversa', () => {
    it('sem mensagem nova: só o nome do botão, sem selo', () => {
        const { container } = render(<BotaoDaConversa naoLidas={0} onAbrir={() => {}} />);
        expect(screen.getByRole('button')).toHaveAccessibleName('Abrir a conversa');
        expect(container.querySelector('b')).toBeNull();
    });

    it('uma não lida: singular, e o número visível fica fora da leitura', () => {
        const { container } = render(<BotaoDaConversa naoLidas={1} onAbrir={() => {}} />);
        expect(screen.getByRole('button')).toHaveAccessibleName(/^Abrir a conversa\s*, 1 mensagem não lida$/);
        expect(container.querySelector('b')).toHaveAttribute('aria-hidden', 'true');
    });

    it('duas não lidas: plural', () => {
        render(<BotaoDaConversa naoLidas={2} onAbrir={() => {}} />);
        expect(screen.getByRole('button', { name: /2 mensagens não lidas/ })).toBeInTheDocument();
    });

    it('usa o botão secundário da época e abre a mesa', () => {
        const abrir = vi.fn();
        render(<BotaoDaConversa naoLidas={3} onAbrir={abrir} />);
        const b = screen.getByRole('button');
        expect(b).toHaveClass('botao-era', 'vazado');
        expect(b).toHaveAttribute('aria-haspopup', 'dialog');
        fireEvent.click(b);
        expect(abrir).toHaveBeenCalledOnce();
    });

    it('texto das não lidas', () => {
        expect([0, 1, 2, 10].map(textoDeNaoLidas)).toEqual(['0 mensagens não lidas', '1 mensagem não lida', '2 mensagens não lidas', '10 mensagens não lidas']);
    });
});
