import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { props, routerPost } from './inertiaFalso';
import Layout from './Layout';

vi.mock('@inertiajs/react', async () => (await import('./inertiaFalso')).falso);

beforeEach(() => {
    routerPost.mockClear();
});

describe('Menu', () => {
    it('sem jogador oferece Entrar e Criar conta', () => {
        props.current = { jogador: null };
        render(<Layout>conteúdo</Layout>);

        expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
        expect(screen.getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/conta/criar');
        expect(screen.queryByRole('button', { name: 'Sair' })).not.toBeInTheDocument();
    });

    it('conta sai direto, sem confirmação, e mostra o nome', () => {
        props.current = { jogador: { id: 1, nome: 'Ana', visitante: false } };
        render(<Layout>conteúdo</Layout>);

        expect(screen.getByText('Ana')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Criar conta' })).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
        expect(routerPost).toHaveBeenCalledWith('/sair');
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });

    it('visitante que clica em Sair é avisado de que o progresso é apagado', () => {
        props.current = { jogador: { id: 1, nome: null, visitante: true } };
        render(<Layout>conteúdo</Layout>);

        fireEvent.click(screen.getByRole('button', { name: 'Sair' }));

        const dialogo = screen.getByRole('alertdialog', { name: 'Sair apaga o seu progresso' });
        expect(dialogo).toHaveTextContent('apagadas do servidor');
        expect(routerPost).not.toHaveBeenCalled();
        // O foco começa no caminho seguro, não no botão que apaga.
        expect(screen.getByRole('link', { name: 'Criar conta para guardar' })).toHaveFocus();
        expect(screen.getByRole('link', { name: 'Criar conta para guardar' })).toHaveAttribute('href', '/conta/criar');
    });

    it('só apaga depois de "Sair e apagar o progresso"', () => {
        props.current = { jogador: { id: 1, nome: null, visitante: true } };
        render(<Layout>conteúdo</Layout>);

        fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
        fireEvent.click(screen.getByRole('button', { name: 'Sair e apagar o progresso' }));

        expect(routerPost).toHaveBeenCalledWith('/sair', { apagar: true });
    });

    it('Esc e "Continuar jogando" cancelam', () => {
        props.current = { jogador: { id: 1, nome: null, visitante: true } };
        render(<Layout>conteúdo</Layout>);

        fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
        fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
        fireEvent.click(screen.getByRole('button', { name: 'Continuar jogando' }));
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(routerPost).not.toHaveBeenCalled();
    });

    it('o Tab fica preso dentro do diálogo', () => {
        props.current = { jogador: { id: 1, nome: null, visitante: true } };
        render(<Layout>conteúdo</Layout>);
        fireEvent.click(screen.getByRole('button', { name: 'Sair' }));

        const ultimo = screen.getByRole('button', { name: 'Sair e apagar o progresso' });
        ultimo.focus();
        fireEvent.keyDown(ultimo, { key: 'Tab' });
        expect(screen.getByRole('link', { name: 'Criar conta para guardar' })).toHaveFocus();

        fireEvent.keyDown(screen.getByRole('link', { name: 'Criar conta para guardar' }), { key: 'Tab', shiftKey: true });
        expect(ultimo).toHaveFocus();
    });

    it('mostra o aviso vindo do servidor', () => {
        props.current = { jogador: null, aviso: 'Conta criada. Seu progresso fica guardado.' };
        render(<Layout>conteúdo</Layout>);

        expect(screen.getByRole('status')).toHaveTextContent('Conta criada');
    });
});
