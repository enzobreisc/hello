import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', async () => (await import('../componentes/inertiaFalso')).falso);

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
