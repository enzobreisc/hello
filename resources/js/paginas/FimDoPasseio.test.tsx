import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { props } from '../componentes/inertiaFalso';
import FimDoPasseio from './FimDoPasseio';

vi.mock('@inertiajs/react', async () => (await import('../componentes/inertiaFalso')).falso);

beforeEach(() => {
    props.current = { jogador: { nome: null, visitante: true } };
});

describe('FimDoPasseio', () => {
    it('diz que o Passeio é leitura e não pontua, e oferece o modo Fácil', () => {
        const { container } = render(<FimDoPasseio primeira="asm-1" />);
        expect(screen.getByRole('heading', { level: 1, name: 'Você chegou ao fim do Passeio' })).toBeInTheDocument();
        expect(container.textContent).toMatch(/só leitura/);
        expect(container.textContent).toMatch(/não vale pontos nem entra no ranking/);
        expect(container.textContent).toMatch(/0 ponto/);
        expect(screen.getByRole('link', { name: 'Jogar no modo Fácil' })).toHaveAttribute('href', '/modo?sugerido=facil');
        expect(screen.getByRole('link', { name: 'Ver os outros modos' })).toHaveAttribute('href', '/modo');
    });

    it('não apaga o Passeio: dá para reler desde o começo', () => {
        render(<FimDoPasseio primeira="asm-1" />);
        expect(screen.getByRole('link', { name: 'Reler o Passeio desde o começo' })).toHaveAttribute('href', '/passeio/asm-1');
    });

    it('sem trilha ativa, não inventa o link de reler', () => {
        render(<FimDoPasseio primeira={null} />);
        expect(screen.queryByRole('link', { name: /Reler/ })).toBeNull();
    });

    it('leva o foco ao título', async () => {
        await act(async () => {
            render(<FimDoPasseio primeira="asm-1" />);
        });
        expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
    });
});
