import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { props, routerPost } from '../componentes/inertiaFalso';
import Inicio from './Inicio';

vi.mock('@inertiajs/react', async () => (await import('../componentes/inertiaFalso')).falso);
// A espera do servidor lento escuta o router de verdade; aqui não importa.
vi.mock('../cutscenes/abertura/EsperaPorDemora', () => ({ default: () => null }));

const jogador = { id: 1, nome: 'Ana', visitante: false };

beforeEach(() => {
    routerPost.mockClear();
});

describe('Início', () => {
    it('sem jogador, joga como visitante a partir de 1985', () => {
        props.current = { jogador: null };
        render(<Inicio fasesAtivas={[1, 4, 6]} jornada={null} />);
        fireEvent.click(screen.getByRole('button', { name: /Jogar como visitante/ }));
        expect(routerPost).toHaveBeenCalledWith('/visitante');
    });

    it('conta sem nada feito começa a jornada, com o ano da primeira época', () => {
        props.current = { jogador };
        render(<Inicio fasesAtivas={[1, 4, 6]} jornada={{ comecou: false, destino: '/abertura' }} />);
        const botao = screen.getByRole('link', { name: 'Começar a jornada 1985' });
        expect(botao).toHaveAttribute('href', '/abertura');
        expect(screen.queryByText(/Continuar/)).toBeNull();
    });

    it('quem já jogou continua de onde parou, sem ano no botão', () => {
        props.current = { jogador };
        render(<Inicio fasesAtivas={[1, 4, 6]} jornada={{ comecou: true, destino: '/fase/6' }} />);
        expect(screen.getByRole('link', { name: 'Continuar a jornada' })).toHaveAttribute('href', '/fase/6');
    });

    it('o texto fala só das épocas que dá para jogar', () => {
        props.current = { jogador: null };
        render(<Inicio fasesAtivas={[1, 4, 6]} jornada={null} />);
        expect(screen.queryByText(/seis épocas/)).toBeNull();
        expect(screen.getAllByRole('listitem')).toHaveLength(3);
    });
});
