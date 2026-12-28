import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ConfigDaEpoca } from '../epocas';
import type { Jogo } from '../useJogo';
import BotaoExecutar from './BotaoExecutar';

const jogo = { enviando: false, espera: 0, semTentativas: false, executar: vi.fn() } as unknown as Jogo;
const config = { rotuloExecutar: 'Montar e executar' } as ConfigDaEpoca;

function aparelho(consultas: string[]) {
    vi.stubGlobal(
        'matchMedia',
        vi.fn((q: string) => ({ matches: consultas.includes(q), addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    );
}

afterEach(() => vi.unstubAllGlobals());

describe('BotaoExecutar', () => {
    it('no computador mostra o atalho Ctrl+Enter', () => {
        aparelho([]);
        render(<BotaoExecutar jogo={jogo} config={config} logado classe="" />);
        expect(screen.getByRole('button')).toHaveTextContent('Ctrl+Enter');
    });

    it('no toque não anuncia atalho de teclado', () => {
        aparelho(['(hover: none) and (pointer: coarse)']);
        render(<BotaoExecutar jogo={jogo} config={config} logado classe="" />);
        expect(screen.getByRole('button')).not.toHaveTextContent('Ctrl+Enter');
    });

    it('na largura de celular também não', () => {
        aparelho(['(max-width: 899.98px)']);
        render(<BotaoExecutar jogo={jogo} config={config} logado classe="" />);
        expect(screen.getByRole('button')).not.toHaveTextContent('Ctrl+Enter');
    });
});
