import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { router } from '@inertiajs/react';

import { props } from '../componentes/inertiaFalso';
import Abertura from './Abertura';

vi.mock('@inertiajs/react', async () => (await import('../componentes/inertiaFalso')).falso);
// O palco e a caixa de fala são testados nos seus próprios arquivos; aqui só importa a página.
const onFimDaCena: { current: (() => void) | null } = { current: null };
vi.mock('../dialogos', () => ({ CenaDeRoteiro: ({ onFim }: { onFim: () => void }) => { onFimDaCena.current = onFim; return null; } }));
vi.mock('../cutscenes/abertura', () => ({ EsperaPorDemora: () => null, palcoDaAbertura: () => null }));

const roteiro = { id: 'abertura', nos: [] } as unknown as Parameters<typeof Abertura>[0]['roteiro'];

beforeEach(() => {
    props.current = { jogador: null };
});

describe('Abertura', () => {
    it('tem um h1 com o nome da cena, para o leitor de tela (a cena em si é arte)', () => {
        render(<Abertura roteiro={roteiro} progresso={null} primeiraFase={1} />);
        expect(screen.getByRole('heading', { level: 1, name: 'Abertura: vitrine de loja de componentes' })).toBeInTheDocument();
    });

    it('é a última cena da entrada: ao terminar vai para a primeira fase, não para /modo', () => {
        render(<Abertura roteiro={roteiro} progresso={null} primeiraFase={1} />);
        onFimDaCena.current?.();
        expect(router.visit).toHaveBeenCalledWith('/fase/1');
    });
});
