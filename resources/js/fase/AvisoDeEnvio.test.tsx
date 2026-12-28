import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AvisoDeEnvio from './AvisoDeEnvio';

const post = vi.fn();
vi.mock('@inertiajs/react', () => ({ router: { post: (...a: unknown[]) => post(...a) } }));

beforeEach(() => post.mockClear());

describe('AvisoDeEnvio sem sessão', () => {
    it('"Entrar como visitante" cria o visitante e pede para voltar à mesma fase, sem perder o que está na tela', () => {
        window.history.pushState({}, '', '/fase/4');
        render(<AvisoDeEnvio envio={{ tipo: 'parado' } as never} espera={0} semJogador />);
        fireEvent.click(screen.getByRole('button', { name: 'Entrar como visitante' }));
        expect(post).toHaveBeenCalledWith('/visitante', { volta: '/fase/4' }, { preserveState: true });
    });
});
