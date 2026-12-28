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

    describe('nova jornada', () => {
        it('só aparece para quem já começou a jornada', () => {
            props.current = { jogador };
            render(<Inicio fasesAtivas={[1, 4, 6]} jornada={{ comecou: false, destino: '/abertura' }} />);
            expect(screen.queryByRole('button', { name: 'Nova jornada' })).toBeNull();
        });

        it('sem jogador, não aparece', () => {
            props.current = { jogador: null };
            render(<Inicio fasesAtivas={[1, 4, 6]} jornada={null} />);
            expect(screen.queryByRole('button', { name: 'Nova jornada' })).toBeNull();
        });

        it('pede confirmação antes de apagar, e Cancelar não envia nada', () => {
            props.current = { jogador };
            render(<Inicio fasesAtivas={[1, 4, 6]} jornada={{ comecou: true, destino: '/fase/6' }} />);
            fireEvent.click(screen.getByRole('button', { name: 'Nova jornada' }));
            expect(screen.getByText(/Não dá para desfazer/)).toBeInTheDocument();
            expect(routerPost).not.toHaveBeenCalled();
            fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
            expect(routerPost).not.toHaveBeenCalled();
            expect(screen.queryByText(/Não dá para desfazer/)).toBeNull();
        });

        it('confirmado, envia o pedido de zerar a própria jornada', () => {
            props.current = { jogador };
            render(<Inicio fasesAtivas={[1, 4, 6]} jornada={{ comecou: true, destino: '/fase/6' }} />);
            fireEvent.click(screen.getByRole('button', { name: 'Nova jornada' }));
            fireEvent.click(screen.getByRole('button', { name: 'Sim, apagar e recomeçar' }));
            expect(routerPost).toHaveBeenCalledWith('/jornada/nova', { confirmar: true }, expect.objectContaining({ onFinish: expect.any(Function) }));
        });

        it('o visitante também vê o botão, com a mesma regra', () => {
            props.current = { jogador: { id: 2, nome: 'Visitante', visitante: true } };
            render(<Inicio fasesAtivas={[1, 4, 6]} jornada={{ comecou: true, destino: '/fase/4' }} />);
            expect(screen.getByRole('button', { name: 'Nova jornada' })).toBeInTheDocument();
        });
    });
});
