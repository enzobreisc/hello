import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', async () => (await import('../componentes/inertiaFalso')).falso);

import Perfil, { formatarTempo } from './Perfil';
import Ranking from './Ranking';

const base = { pagina: 1, paginas: 1, total: 2, por_pagina: 25 };

describe('Ranking', () => {
    it('põe pontos antes da fita, para que o número não fique fora da tela no celular', () => {
        render(<Ranking {...base} linhas={[{ posicao: 1, jogador: 'ana', pontos: 450, tarefas: 4 }]} eu={null} />);

        const cabecalhos = screen.getAllByRole('columnheader').map((th) => th.textContent);
        expect(cabecalhos).toEqual(['Posição', 'Jogador', 'Pontos', 'Tarefas']);

        const celulas = within(screen.getAllByRole('row')[1]).getAllByRole('cell');
        expect(celulas[2]).toHaveTextContent('450');
        expect(celulas[3].querySelector('.fita')).not.toBeNull();
    });

    it('lista posição, apelido, tarefas e pontos, e marca quem está jogando', () => {
        render(
            <Ranking
                {...base}
                linhas={[
                    { posicao: 1, jogador: 'ana', pontos: 450, tarefas: 4 },
                    {
                        posicao: 2,
                        jogador: 'dev-ab12cd',
                        pontos: 100,
                        tarefas: 1,
                    },
                ]}
                eu={{
                    jogador: 'dev-ab12cd',
                    fora_do_ranking: false,
                    situacao: { posicao: 2, pontos: 100, tarefas: 1 },
                }}
            />,
        );

        const linhas = screen.getAllByRole('row');
        expect(within(linhas[1]).getByRole('link', { name: 'ana' })).toHaveAttribute('href', '/jogador/ana');
        expect(within(linhas[1]).getByText('450')).toBeInTheDocument();
        expect(within(linhas[2]).getByText('você')).toBeInTheDocument();
        expect(screen.getByLabelText('Posição 2')).toBeInTheDocument();
        expect(screen.getAllByRole('img', { name: '4 de 15 tarefas' })).toHaveLength(1);
    });

    it('destaca as três primeiras posições e mostra o cabeçalho com a explicação', () => {
        const linhas = [1, 2, 3, 4].map((posicao) => ({
            posicao,
            jogador: `dev${posicao}`,
            pontos: 100 - posicao,
            tarefas: posicao,
        }));
        const { container } = render(<Ranking {...base} total={4} linhas={linhas} eu={null} />);

        const corpo = container.querySelectorAll('tbody tr');
        expect(corpo[0]).toHaveClass('top');
        expect(corpo[2]).toHaveClass('top');
        expect(corpo[3]).not.toHaveClass('top');
        expect(screen.getByRole('columnheader', { name: 'Posição' })).toBeInTheDocument();
        expect(screen.getByText(/só conta tarefa corrigida no servidor/)).toBeInTheDocument();
        expect(screen.getByText(/A fita mostra as tarefas concluídas/)).toBeInTheDocument();
    });

    it('fala "1 tarefa" e "1 ponto" no singular', () => {
        render(<Ranking {...base} linhas={[]} eu={{ jogador: 'x', fora_do_ranking: false, situacao: { posicao: 3, pontos: 1, tarefas: 1 } }} />);

        expect(screen.getByText('1 ponto · 1 tarefa')).toBeInTheDocument();
    });

    it('sem ninguém, explica; e quem ficou de fora vê o aviso', () => {
        render(<Ranking {...base} total={0} linhas={[]} eu={{ jogador: 'x', fora_do_ranking: true, situacao: null }} />);

        expect(screen.getByText(/Ninguém pontuou ainda/)).toBeInTheDocument();
        expect(screen.getByText(/ficar fora do ranking/)).toBeInTheDocument();
    });

    it('só mostra a navegação quando há mais de uma página', () => {
        const { rerender } = render(<Ranking {...base} linhas={[]} eu={null} />);
        expect(screen.queryByRole('navigation', { name: 'Páginas do ranking' })).toBeNull();

        rerender(<Ranking {...base} pagina={2} paginas={3} linhas={[]} eu={null} />);
        expect(screen.getByRole('link', { name: /Anterior/ })).toHaveAttribute('href', '/ranking?pagina=1');
        expect(screen.getByRole('link', { name: /Próxima/ })).toHaveAttribute('href', '/ranking?pagina=3');
    });
});

describe('Perfil', () => {
    const perfil = {
        jogador: 'ana',
        ranking: { posicao: 1, pontos: 150, tarefas: 2 },
        resumo: {
            tarefas: 2,
            de: 15,
            total_do_jogo: 30,
            pontos: 150,
            com_ajuda: 1,
            tempo_s: 4000,
        },
        por_modo: {
            facil: {
                rotulo: 'Fácil',
                multiplicador: 0.5,
                tarefas: 1,
                pontos: 50,
            },
            normal: {
                rotulo: 'Normal',
                multiplicador: 1,
                tarefas: 1,
                pontos: 100,
            },
            dificil: {
                rotulo: 'Difícil',
                multiplicador: 1.5,
                tarefas: 0,
                pontos: 0,
            },
        },
        fases: [
            {
                numero: 1,
                ano: 1985,
                arquivo: 'hello.asm',
                linguagem: 'Assembly',
                total: 5,
                feitas: 2,
                tarefas: [
                    {
                        id: 'asm-1',
                        nome: 'Soma da lista',
                        modo: 'normal' as const,
                        pontos: 100,
                        com_ajuda: false,
                        tempo_s: 300,
                    },
                    {
                        id: 'asm-2',
                        nome: 'Maior valor',
                        modo: 'facil' as const,
                        pontos: 0,
                        com_ajuda: true,
                        tempo_s: null,
                    },
                ],
            },
        ],
    };

    it('explica de onde vêm os pontos e por que o total é 15 num jogo de 30', () => {
        render(<Perfil perfil={perfil} meu={null} />);

        expect(screen.getByText('Tarefas no ranking')).toBeInTheDocument();
        expect(screen.getByText(/menos o custo das pistas/)).toHaveTextContent('Só contam para o ranking as 15 tarefas das fases corrigidas no servidor (o jogo todo tem 30)');
    });

    it('mostra totais, tarefas por modo e cada tarefa feita', () => {
        render(<Perfil perfil={perfil} meu={null} />);

        expect(screen.getByRole('heading', { level: 1, name: 'ana' })).toBeInTheDocument();
        expect(screen.getByText('#1')).toBeInTheDocument();
        expect(screen.getByText('1 h 06 min')).toBeInTheDocument();
        expect(screen.getByText('×1,5')).toBeInTheDocument();
        expect(screen.getByText('Soma da lista')).toBeInTheDocument();
        expect(screen.getByText('com ajuda')).toBeInTheDocument();
        expect(screen.queryByLabelText(/Apelido público/)).toBeNull();
    });

    it('no próprio perfil aparece o formulário de apelido e de ficar fora', () => {
        render(
            <Perfil
                perfil={perfil}
                meu={{
                    apelido: null,
                    codigo_publico: 'dev-ab12cd',
                    fora_do_ranking: false,
                    visitante: true,
                }}
            />,
        );

        expect(screen.getByLabelText(/Apelido público/)).toHaveValue('');
        expect(screen.getByRole('checkbox', { name: /Ficar fora do ranking/ })).not.toBeChecked();
        expect(screen.getByText(/dev-ab12cd/)).toBeInTheDocument();
    });

    it('formata o tempo', () => {
        expect(formatarTempo(null)).toBe('—');
        expect(formatarTempo(42)).toBe('42 s');
        expect(formatarTempo(75)).toBe('1 min 15 s');
    });
});
