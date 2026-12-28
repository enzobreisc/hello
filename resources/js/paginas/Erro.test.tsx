import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import Erro from './Erro';

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    Link: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
        <a href={href} className={className}>
            {children}
        </a>
    ),
    router: { post: vi.fn() },
    usePage: () => ({ props: { jogador: null } }),
}));

describe('Página de erro', () => {
    it('explica o 404 em português e leva ao início', () => {
        render(<Erro status={404} />);
        expect(screen.getByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Voltar ao início' })).toHaveAttribute('href', '/');
    });

    it('no 404 não promete "versão 2" nem oferece Recarregar; num erro de servidor oferece', () => {
        const { rerender } = render(<Erro status={404} />);
        expect(screen.queryByText(/versão 2/)).toBeNull();
        expect(screen.queryByRole('button', { name: 'Recarregar' })).toBeNull();

        rerender(<Erro status={503} />);
        expect(screen.getByRole('button', { name: 'Recarregar' })).toBeInTheDocument();
    });

    it('usa uma mensagem genérica para status desconhecido', () => {
        render(<Erro status={500} />);
        expect(screen.getByRole('heading', { name: 'Algo deu errado' })).toBeInTheDocument();
    });
});
