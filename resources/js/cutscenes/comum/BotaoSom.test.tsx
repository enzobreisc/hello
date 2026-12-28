import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import BotaoSom from './BotaoSom';

describe('Botão de som', () => {
    it('o nome acessível é o que está escrito, e muda com o estado (sem aria-pressed nem title contraditórios)', () => {
        render(<BotaoSom />);
        const botao = screen.getByRole('button', { name: /^Som: (ligado|desligado)$/ });
        const antes = botao.textContent;
        expect(botao).not.toHaveAttribute('aria-pressed');
        expect(botao).not.toHaveAttribute('title');
        fireEvent.click(botao);
        expect(botao).toHaveAccessibleName(antes === 'Som: ligado' ? 'Som: desligado' : 'Som: ligado');
    });

    it('na versão de ícone, o nome segue o mesmo estado', () => {
        render(<BotaoSom icone />);
        const botao = screen.getByRole('button', { name: /^Som: (ligado|desligado)$/ });
        const antes = botao.getAttribute('aria-label');
        fireEvent.click(botao);
        expect(botao.getAttribute('aria-label')).not.toBe(antes);
        expect(botao).not.toHaveAttribute('title');
    });
});
