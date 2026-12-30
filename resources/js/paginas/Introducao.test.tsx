import { render, screen, within } from '@testing-library/react';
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

    it('fica fora do contexto das telas do jogo: sem cabeçalho, sem som e sem ano de fase fora da lista de arquivos', () => {
        const { container } = render(<Introducao />);
        expect(container.querySelector('header')).toBeNull();
        expect(container.querySelector('audio')).toBeNull();
        const lista = screen.getByRole('list', { name: 'Os seis arquivos' });
        const fora = container.cloneNode(true) as HTMLElement;
        fora.querySelector('.intro-arquivos')?.remove();
        fora.querySelector('.intro-trilha')?.remove();
        // Só a frase de apresentação cita o intervalo; nenhum ano solto de uma fase.
        expect(fora.textContent?.replace('de 1985 a 2026', '')).not.toMatch(/19\d\d|20\d\d/);
        expect(lista).toBeInTheDocument();
    });

    it('mostra os seis arquivos, na ordem das épocas', () => {
        render(<Introducao />);
        const itens = within(screen.getByRole('list', { name: 'Os seis arquivos' })).getAllByRole('listitem');
        expect(itens.map((li) => li.textContent)).toEqual([
            '1/6hello.asm1985Assembly',
            '2/6hello.c1989C',
            '3/6hello.php2000PHP',
            '4/6hello.sql2005SQL',
            '5/6hello.js2015JavaScript',
            '6/6hello.md2026Agentes de IA',
        ]);
    });

    it('a cena do esboço é uma imagem descrita, e as folhas dos arquivos são só enfeite para o leitor de tela', () => {
        const { container } = render(<Introducao />);
        expect(screen.getByRole('img', { name: /metade pronta, metade em esboço/ })).toBeInTheDocument();
        for (const forma of container.querySelectorAll('.intro-arq-forma, .intro-arq-monitor')) {
            expect(forma).toHaveAttribute('aria-hidden', 'true');
        }
    });
});
