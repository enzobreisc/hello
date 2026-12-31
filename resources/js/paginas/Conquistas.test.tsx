import { act, cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', async () => (await import('../componentes/inertiaFalso')).falso);

import AvisoDeConquista, { DURACAO_DO_AVISO_MS } from '../conquistas/AvisoDeConquista';
import { avisarConquistas, conquistasValidas, enviarMarcos } from '../conquistas/avisos';
import { props } from '../componentes/inertiaFalso';
import Layout from '../componentes/Layout';
import Conquistas from './Conquistas';

const selo = (codigo: string, titulo: string, fase: number, ganha = false) => ({ codigo, titulo, fase, ano: [1985, 1989, 2000, 2005, 2015, 2026][fase - 1], ganha });
const selos = [
    selo('mesa-do-fundo', 'Mesa do fundo', 1, true),
    selo('pulso-unico', 'Pulso único', 3),
    selo('conquista-do-futuro', 'Conquista do futuro', 6),
];
const lembrancas = [
    { codigo: 'folha-dalva', titulo: 'A folha do caderno da Dalva', fase: 1, ano: 1985, ganha: true },
    { codigo: 'disquete-vania', titulo: 'O disquete "hello.c, NÃO FORMATAR"', fase: 2, ano: 1989, ganha: false },
];

beforeEach(() => {
    props.current = { jogador: { id: 1, nome: null, visitante: true }, escritorio_ligado: true };
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('página de conquistas', () => {
    it('as contagens vêm das props, não de número fixo', () => {
        render(<Conquistas selos={selos} lembrancas={lembrancas} />);

        expect(screen.getByTestId('contagem-selos')).toHaveTextContent('1 de 3 selos');
        expect(screen.getByTestId('contagem-lembrancas')).toHaveTextContent('1 de 2 lembranças');
        expect(screen.getByText('São só enfeite: ninguém ganha vantagem com eles.')).toBeInTheDocument();
    });

    it('selo ganho e por ganhar ficam distintos, e o por ganhar não entrega a regra', () => {
        const { container } = render(<Conquistas selos={selos} lembrancas={lembrancas} />);

        const ganho = container.querySelector('[data-codigo="mesa-do-fundo"]') as HTMLElement;
        const preso = container.querySelector('[data-codigo="pulso-unico"]') as HTMLElement;
        expect(ganho).toHaveClass('ok');
        expect(within(ganho).getByText('Conquistado')).toBeInTheDocument();
        expect(preso).toHaveClass('off');
        expect(within(preso).getByText('Ainda por descobrir')).toBeInTheDocument();
        expect(preso.querySelector('.cq-lock')).not.toBeNull();
        expect(ganho.querySelector('.cq-lock')).toBeNull();
    });

    it('lembrança por ganhar vem sem o título e diz o que falta', () => {
        render(<Conquistas selos={selos} lembrancas={lembrancas} />);

        expect(screen.getByText('A folha do caderno da Dalva')).toBeInTheDocument();
        expect(screen.queryByText(/NÃO FORMATAR/)).toBeNull();
        expect(screen.getByText('Lembrança de 1989')).toBeInTheDocument();
        expect(screen.getByText('Termine as cinco tarefas de 1989.')).toBeInTheDocument();
    });

    it('um código que a tela não desenhou usa o desenho genérico, sem quebrar', () => {
        const { container } = render(<Conquistas selos={[selo('conquista-do-futuro', 'Conquista do futuro', 6, true)]} lembrancas={[]} />);

        const s = container.querySelector('[data-codigo="conquista-do-futuro"]') as HTMLElement;
        expect(s.querySelector('svg path')).not.toBeNull();
        expect(screen.getByText('Conquista do futuro')).toBeInTheDocument();
    });

    it('título com marcação aparece como texto', () => {
        const { container } = render(<Conquistas selos={[selo('x', '<img src=x onerror=alert(1)>', 1, true)]} lembrancas={[]} />);

        expect(container.querySelector('img')).toBeNull();
        expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    });

    it.each([390, 1440])('a mesma estrutura serve a %i px (a diferença é só de CSS)', (largura) => {
        vi.stubGlobal('innerWidth', largura);
        const { container } = render(<Conquistas selos={selos} lembrancas={lembrancas} />);

        expect(container.querySelectorAll('.cq-lems > li')).toHaveLength(2);
        expect(container.querySelectorAll('.cq-selos > li')).toHaveLength(3);
        expect(screen.getByRole('link', { name: 'Voltar' })).toHaveAttribute('href', '/');
    });
});

describe('menu', () => {
    it('o link Conquistas só existe com o escritório ligado', () => {
        render(<Layout>x</Layout>);
        expect(screen.getByRole('link', { name: 'Conquistas' })).toHaveAttribute('href', '/conquistas');

        cleanup();
        props.current = { jogador: null, escritorio_ligado: false };
        render(<Layout>x</Layout>);
        expect(screen.queryByRole('link', { name: 'Conquistas' })).toBeNull();

        cleanup();
        props.current = { jogador: null };
        render(<Layout>x</Layout>);
        expect(screen.queryByRole('link', { name: 'Conquistas' })).toBeNull();
    });
});

describe('aviso de conquista nova', () => {
    it('anuncia o título, é um status discreto e some sozinho', () => {
        vi.useFakeTimers();
        render(<AvisoDeConquista />);
        const lugar = screen.getByRole('status');
        expect(lugar).toBeEmptyDOMElement();

        act(() => avisarConquistas([{ codigo: 'mesa-do-fundo', titulo: 'Mesa do fundo' }]));
        expect(within(lugar).getByText('Mesa do fundo')).toBeInTheDocument();
        expect(within(lugar).getByText('Conquista nova')).toBeInTheDocument();
        expect(within(lugar).getByRole('link', { name: 'Ver' })).toHaveAttribute('href', '/conquistas');

        act(() => void vi.advanceTimersByTime(DURACAO_DO_AVISO_MS + 10));
        expect(lugar).toBeEmptyDOMElement();
    });

    it('mais de uma conquista entra em fila, uma de cada vez', () => {
        vi.useFakeTimers();
        render(<AvisoDeConquista />);

        act(() => avisarConquistas([{ codigo: 'a', titulo: 'Primeira' }, { codigo: 'b', titulo: 'Segunda' }]));
        expect(screen.getByText('Primeira')).toBeInTheDocument();
        expect(screen.queryByText('Segunda')).toBeNull();
        act(() => void vi.advanceTimersByTime(DURACAO_DO_AVISO_MS + 10));
        expect(screen.getByText('Segunda')).toBeInTheDocument();
    });

    it('lixo no lugar da lista é descartado, e título vira texto', () => {
        expect(conquistasValidas(null)).toEqual([]);
        expect(conquistasValidas([{ codigo: 1, titulo: 'x' }, { codigo: 'a' }, { codigo: 'b', titulo: '  ' }])).toEqual([]);

        render(<AvisoDeConquista />);
        act(() => avisarConquistas([{ codigo: 'a', titulo: '<b>negrito</b>' }]));
        expect(screen.getByText('<b>negrito</b>')).toBeInTheDocument();
        expect(document.querySelector('.cq-aviso b b')).toBeNull();
    });

    it('enviarMarcos avisa só do que o servidor devolveu e não quebra sem rede', async () => {
        const ouvinte = vi.fn();
        window.addEventListener('hello:conquistas', ouvinte);
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ conquistas_novas: [{ codigo: 'mesa-do-fundo', titulo: 'Mesa do fundo' }] }) }));
        await enviarMarcos(1, ['balde']);
        expect(ouvinte).toHaveBeenCalledTimes(1);
        const chamada = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
        expect(chamada[0]).toBe('/escritorio/1/marcos');
        expect(JSON.parse(chamada[1].body)).toEqual({ objetos: ['balde'] });

        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('sem rede')));
        await expect(enviarMarcos(1, ['balde'])).resolves.toBeUndefined();
        expect(ouvinte).toHaveBeenCalledTimes(1);
        window.removeEventListener('hello:conquistas', ouvinte);
    });
});
