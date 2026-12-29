import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Introducao from './Introducao';

vi.mock('@inertiajs/react', async () => (await import('../componentes/inertiaFalso')).falso);

describe('Introducao', () => {
    it('mostra a marca, a frase e leva o "Continuar" para a escolha do modo', () => {
        render(<Introducao />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('hello.*');
        expect(screen.getByText('cinco tarefas, seis épocas')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Continuar' })).toHaveAttribute('href', '/modo');
    });

    it('fica fora do contexto das telas do jogo: sem cabeçalho, sem ano e sem som', () => {
        const { container } = render(<Introducao />);
        expect(container.querySelector('header')).toBeNull();
        expect(container.querySelector('audio')).toBeNull();
        expect(container.textContent).not.toMatch(/19\d\d|20\d\d/);
    });
});
