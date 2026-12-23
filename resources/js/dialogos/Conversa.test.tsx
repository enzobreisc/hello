import { act, fireEvent, render, screen } from '@testing-library/react';
import { useLayoutEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useConversa } from '../cutscenes/comum/conversa';
import Dialogo from './Dialogo';
import { roteiroDeExemplo } from './testes/roteiro-exemplo';

/** Palco de teste que sabe onde cada um fica: publica a projeção, como o Estagio. */
function PalcoComLugares() {
    const conversa = useConversa();
    const publicar = conversa?.publicar;
    useLayoutEffect(() => {
        publicar?.({
            largura: 1280,
            altura: 800,
            pontos: { hello: { x: 700, y: 260, abre: 'esquerda' }, dalva: { x: 980, y: 330, abre: 'esquerda' } },
        });
        return () => publicar?.(null);
    }, [publicar]);
    return <div data-testid="palco" data-plano={conversa?.plano} data-atores={conversa?.atores.map((a) => a.id).join(',')} />;
}

const apertar = (tecla: string) => fireEvent.keyDown(document.body, { key: tecla });

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('conversa em cena', () => {
    it('sem palco que publique lugares, fica a caixa de fala de baixo', () => {
        const { container } = render(
            <Dialogo roteiro={roteiroDeExemplo()} reduzirMovimento={false} onFim={vi.fn()}>
                <div data-testid="palco" />
            </Dialogo>,
        );
        expect(container.querySelector('.dialogo-balao')).toBeNull();
        expect(container.querySelector('.dialogo')).not.toHaveAttribute('data-modo');
    });

    it('a narração vira legenda e a fala vira balão preso a quem fala, com o Hello na voz da época', () => {
        const { container } = render(
            <Dialogo roteiro={roteiroDeExemplo()} reduzirMovimento onFim={vi.fn()}>
                <PalcoComLugares />
            </Dialogo>,
        );
        expect(container.querySelector('.dialogo')).toHaveAttribute('data-modo', 'cena');
        // s1: narração, sem balão
        expect(container.querySelector('.dialogo-balao')).toBeNull();
        expect(container.querySelector('.dialogo-caixa[data-falante="narracao"]')).not.toBeNull();

        apertar('Enter'); // s2: o Hello fala pela tela de 1985
        const balao = container.querySelector('.dialogo-balao')!;
        expect(balao).toHaveAttribute('data-voz', 'fosforo');
        expect(balao).toContainElement(screen.getByTestId('dialogo-texto'));
        expect(screen.getByTestId('palco')).toHaveAttribute('data-plano', 'tela');
        // o caminho do teclado e do leitor de tela continua o mesmo
        expect(screen.getByRole('button', { name: /Continuar/ })).toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('CINCO FATORIAL!!');
    });

    it('quem fala entra em cena e o clique no quadro avança', () => {
        const { container } = render(
            <Dialogo roteiro={roteiroDeExemplo()} reduzirMovimento onFim={vi.fn()}>
                <PalcoComLugares />
            </Dialogo>,
        );
        apertar('Enter');
        apertar('Enter'); // esc: a Dalva pergunta
        expect(screen.getByTestId('palco')).toHaveAttribute('data-atores', 'dalva');
        expect(container.querySelector('.dialogo-balao')).not.toHaveAttribute('data-voz');
        expect(screen.getByRole('group', { name: 'Sua resposta' })).toBeInTheDocument();

        act(() => {
            fireEvent.click(screen.getByRole('button', { name: /mudou meu jeito/ }));
        });
        fireEvent.click(container.querySelector('.dialogo-clique')!);
        expect(screen.getByRole('status')).toHaveTextContent('memória: 640k.');
    });
});
