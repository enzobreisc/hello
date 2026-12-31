import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { props } from '../componentes/inertiaFalso';
import Final from './Final';

vi.mock('@inertiajs/react', async () => (await import('../componentes/inertiaFalso')).falso);
// A cena em si tem testes próprios: aqui só interessa o que acontece quando ela termina.
vi.mock('../dialogos', () => ({
    CenaDeRoteiro: ({ onFim }: { onFim: () => void }) => (
        <button type="button" onClick={onFim}>
            fim da cena
        </button>
    ),
}));
vi.mock('../cutscenes/final', () => ({ palcoDoFinal: {} }));

const roteiro = { id: 'final' } as never;

beforeEach(async () => {
    props.current = { jogador: { nome: null, visitante: true } };
    const { router } = await import('@inertiajs/react');
    (router.visit as unknown as ReturnType<typeof vi.fn>).mockClear();
});

describe('Final', () => {
    it('vindo do Passeio, o fim da cena abre a ponte para o Fácil em vez de voltar ao início', async () => {
        const { router } = await import('@inertiajs/react');
        render(<Final roteiro={roteiro} progresso={null} passeio={{ primeira: 'asm-1' }} />);
        fireEvent.click(screen.getByRole('button', { name: 'fim da cena' }));
        expect(screen.getByRole('link', { name: 'Jogar no modo Fácil' })).toBeInTheDocument();
        expect(router.visit).not.toHaveBeenCalled();
    });

    it('sem Passeio, o fim da cena volta ao início como sempre', async () => {
        const { router } = await import('@inertiajs/react');
        render(<Final roteiro={roteiro} progresso={null} />);
        fireEvent.click(screen.getByRole('button', { name: 'fim da cena' }));
        expect(router.visit).toHaveBeenCalledWith('/');
        expect(screen.queryByRole('link', { name: 'Jogar no modo Fácil' })).toBeNull();
    });
});
