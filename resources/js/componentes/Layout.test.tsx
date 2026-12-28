import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { props, routerPost } from './inertiaFalso';
import Layout from './Layout';

vi.mock('@inertiajs/react', async () => (await import('./inertiaFalso')).falso);

/** Muda o caminho que o Layout lê (window.location), como a navegação do Inertia faria. */
function irPara(caminho: string) {
    window.history.pushState({}, '', caminho);
}

beforeEach(() => {
    routerPost.mockClear();
    irPara('/');
});

afterEach(() => {
    irPara('/');
});

describe('Menu', () => {
    it('sem jogador oferece Entrar e Criar conta', () => {
        props.current = { jogador: null };
        render(<Layout>conteúdo</Layout>);

        expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
        expect(screen.getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/conta/criar');
        expect(screen.queryByRole('button', { name: 'Sair' })).not.toBeInTheDocument();
    });

    it('visitante não vê Sair nem Perfil, e vê Criar conta e Entrar', () => {
        props.current = { jogador: { id: 1, nome: null, visitante: true } };
        render(<Layout>conteúdo</Layout>);

        expect(screen.getByText('Visitante')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Sair' })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Perfil' })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/conta/criar');
        expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
    });

    it('conta tem Perfil e Sair direto, sem confirmação, e mostra o nome', () => {
        props.current = { jogador: { id: 1, nome: 'Ana', visitante: false } };
        render(<Layout>conteúdo</Layout>);

        expect(screen.getByText('Ana')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Perfil' })).toHaveAttribute('href', '/perfil');
        expect(screen.queryByRole('link', { name: 'Criar conta' })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Entrar' })).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
        expect(routerPost).toHaveBeenCalledWith('/sair');
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });

    it('mostra o aviso vindo do servidor', () => {
        props.current = { jogador: null, aviso: 'Conta criada. Seu progresso fica guardado.' };
        render(<Layout>conteúdo</Layout>);

        expect(screen.getByRole('status')).toHaveTextContent('Conta criada');
    });
});

describe('Página atual e tela de entrar', () => {
    it('marca a página atual com aria-current="page"', () => {
        irPara('/ranking');
        props.current = { jogador: null };
        render(<Layout>conteúdo</Layout>);

        expect(screen.getByRole('link', { name: 'Ranking' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: 'Entrar' })).not.toHaveAttribute('aria-current');
    });

    it('na tela de entrar não mostra o link Entrar', () => {
        irPara('/entrar');
        props.current = { jogador: null };
        render(<Layout>conteúdo</Layout>);

        expect(screen.queryByRole('link', { name: 'Entrar' })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Criar conta' })).toBeInTheDocument();
    });

    it('na tela de criar conta não mostra o link Criar conta', () => {
        irPara('/conta/criar');
        props.current = { jogador: null };
        render(<Layout>conteúdo</Layout>);

        expect(screen.queryByRole('link', { name: 'Criar conta' })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Entrar' })).toBeInTheDocument();
    });
});

describe('Menu no celular', () => {
    it('o botão Menu abre e fecha a lista, com aria-expanded', () => {
        props.current = { jogador: null };
        render(<Layout>conteúdo</Layout>);

        const botao = screen.getByRole('button', { name: 'Menu' });
        expect(botao).toHaveAttribute('aria-expanded', 'false');
        expect(botao).toHaveAttribute('aria-controls', 'menu-conta');

        fireEvent.click(botao);
        expect(botao).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('navigation', { name: 'Conta' })).toHaveClass('aberto');

        fireEvent.click(botao);
        expect(botao).toHaveAttribute('aria-expanded', 'false');
    });
});

describe('Rodapé', () => {
    it('aparece nas telas da moldura, com Especificação, Status, GitHub, contato e licença', () => {
        props.current = { jogador: null };
        render(<Layout>conteúdo</Layout>);

        const rodape = screen.getByRole('navigation', { name: 'Sobre o jogo' });
        expect(within(rodape).getByRole('link', { name: 'Especificação' })).toHaveAttribute('href', '/spec');
        expect(within(rodape).getByRole('link', { name: 'Status' })).toHaveAttribute('href', '/status');
        expect(within(rodape).getByRole('link', { name: 'Código no GitHub' })).toHaveAttribute('href', 'https://github.com/enzobreisc/hello');
        expect(within(rodape).getByRole('link', { name: 'Contato (issues)' })).toHaveAttribute('href', 'https://github.com/enzobreisc/hello/issues');
        expect(within(rodape).getByRole('link', { name: 'Licença MIT' })).toHaveAttribute('href', 'https://github.com/enzobreisc/hello/blob/main/LICENSE');
    });

    it('não aparece nas telas de época (fase, viagem), que não podem rolar', () => {
        props.current = { jogador: null };
        render(<Layout epoca>conteúdo</Layout>);

        expect(screen.queryByRole('navigation', { name: 'Sobre o jogo' })).not.toBeInTheDocument();
    });
});
