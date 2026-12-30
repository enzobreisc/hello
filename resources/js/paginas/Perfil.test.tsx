import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', async () => (await import('../componentes/inertiaFalso')).falso);

import { apagar, put } from '../componentes/inertiaFalso';
import Perfil from './Perfil';

const perfil = {
    jogador: 'ana',
    ranking: { posicao: 1, pontos: 150, tarefas: 3 },
    resumo: {
        tarefas: 3,
        de: 15,
        total_do_jogo: 30,
        pontos: 150,
        com_ajuda: 0,
        tempo_s: 140,
    },
    por_modo: {
        facil: { rotulo: 'Fácil', multiplicador: 0.5, tarefas: 1, pontos: 50 },
        normal: { rotulo: 'Normal', multiplicador: 1, tarefas: 1, pontos: 100 },
        dificil: { rotulo: 'Difícil', multiplicador: 1.5, tarefas: 3, pontos: 0 },
    },
    fases: [],
};

describe('Perfil: tempo e cartões de modo', () => {
    it('chama o total de "Tempo até aprovar" e explica a regra no texto de cima, não só no rodapé', () => {
        render(<Perfil perfil={perfil} meu={null} />);

        const totais = screen.getByText('Tempo até aprovar').closest('dl') as HTMLElement;
        expect(within(totais).getByText('Tempo até aprovar')).toBeInTheDocument();
        expect(within(totais).queryByText('Tempo jogado')).toBeNull();
        expect(within(totais).getByText('2 min 20 s')).toBeInTheDocument();

        expect(screen.getByText(/Tempo até aprovar: a soma, das tarefas que contam para o ranking, do primeiro envio até a aprovação de cada uma/)).toBeInTheDocument();
        expect(screen.queryByText('Tempo = do primeiro envio da tarefa até a aprovação.')).toBeNull();
    });

    it('separa o número de cada modo da palavra "tarefas", para o cartão do Difícil não estourar', () => {
        render(<Perfil perfil={perfil} meu={null} />);

        const cartao = screen.getByText('Difícil').closest('li') as HTMLElement;
        const numero = cartao.querySelector('.conta');
        expect(numero?.firstChild?.textContent).toBe('3');
        expect(within(numero as HTMLElement).getByText('tarefas')).toHaveClass('conta-rotulo');
    });
});

describe('Perfil: aviso de tarefa com ajuda', () => {
    it('cobre a solução comentada e o Passeio, sem dizer "solução à vista"', () => {
        const comAjuda = { ...perfil, resumo: { ...perfil.resumo, com_ajuda: 2 } };
        const { container } = render(<Perfil perfil={comAjuda} meu={null} />);

        expect(container.textContent).not.toMatch(/solução à vista/);
        expect(screen.getByText(/2 tarefas feitas com ajuda \(solução comentada ou Passeio\)/)).toBeInTheDocument();
    });
});

describe('Perfil: trocar a senha e excluir a conta', () => {
    const meuDeConta = { nome: 'Ana', apelido: 'ana', codigo_publico: 'dev-abc123', fora_do_ranking: false, visitante: false };

    it('quem tem conta vê as duas áreas; visitante não vê nenhuma', () => {
        const { unmount } = render(<Perfil perfil={perfil} meu={meuDeConta} />);
        expect(screen.getByRole('heading', { name: 'Trocar a senha' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Excluir a conta' })).toBeInTheDocument();
        unmount();

        render(<Perfil perfil={perfil} meu={{ ...meuDeConta, nome: null, visitante: true }} />);
        expect(screen.queryByRole('heading', { name: 'Trocar a senha' })).toBeNull();
        expect(screen.queryByRole('heading', { name: 'Excluir a conta' })).toBeNull();
    });

    it('trocar a senha envia PUT /conta/senha com a atual, a nova e a repetição', () => {
        put.mockClear();
        render(<Perfil perfil={perfil} meu={meuDeConta} />);
        const form = screen.getByRole('heading', { name: 'Trocar a senha' }).closest('form') as HTMLElement;

        fireEvent.change(within(form).getByLabelText('Senha atual'), { target: { value: 'segredo-forte' } });
        fireEvent.change(within(form).getByLabelText('Nova senha'), { target: { value: 'outra-senha-forte' } });
        fireEvent.change(within(form).getByLabelText('Repita a nova senha'), { target: { value: 'outra-senha-forte' } });
        fireEvent.click(within(form).getByRole('button', { name: 'Trocar a senha' }));

        expect(put).toHaveBeenCalledWith('/conta/senha', { senha_atual: 'segredo-forte', password: 'outra-senha-forte', password_confirmation: 'outra-senha-forte' });
    });

    it('excluir só habilita depois de marcar a confirmação, e envia DELETE /conta com a senha', () => {
        apagar.mockClear();
        render(<Perfil perfil={perfil} meu={meuDeConta} />);
        const form = screen.getByRole('heading', { name: 'Excluir a conta' }).closest('form') as HTMLElement;
        const botao = within(form).getByRole('button', { name: 'Excluir a minha conta' });

        expect(botao).toBeDisabled();
        fireEvent.change(within(form).getByLabelText('Sua senha'), { target: { value: 'segredo-forte' } });
        fireEvent.click(within(form).getByRole('checkbox'));
        expect(botao).toBeEnabled();
        fireEvent.click(botao);

        expect(apagar).toHaveBeenCalledWith('/conta', { senha_atual: 'segredo-forte', confirmar: true });
    });
});
