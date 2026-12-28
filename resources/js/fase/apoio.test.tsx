import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { GuiaDaLinguagem as Guia, ResumoDePistas } from '../tipos';
import { useEtapaVencida } from './casca/PainelDoPedido';
import GuiaDaLinguagem from './GuiaDaLinguagem';
import Pistas from './Pistas';

const MEDIA = 'Etapa 1: zere AX antes do laço. Etapa 2: JCXZ desvia antes do laço. Etapa 3: CF avisa o estouro.';
const QUASE = 'XOR AX, AX; JCXZ FIM; ADD AX, [SI]; JC TRAVA';

const dicas = (): ResumoDePistas => ({
    liberadas: [
        { nivel: 2, rotulo: 'Dica média', custo: 0, texto: MEDIA },
        { nivel: 3, rotulo: 'Quase a resposta', custo: 0, texto: QUASE },
    ],
    total: 3,
    proxima: null,
    tentativas: 0,
    gasto: 0,
});

describe('Pistas por etapa', () => {
    it('na etapa 1 não entrega o que é da 2 e da 3, e esconde a pista que resolve tudo', () => {
        const { container } = render(<Pistas dicas={dicas()} erro={null} onLiberar={vi.fn()} etapaAtual={1} totalDeEtapas={3} />);
        expect(screen.getByText(/zere AX antes do laço/)).toBeInTheDocument();
        expect(container.textContent).not.toContain('JCXZ desvia');
        expect(container.textContent).not.toContain('CF avisa');
        const resumo = screen.getByText(/mostra a resposta das 3 etapas/);
        expect(resumo.closest('details')).not.toHaveAttribute('open');
    });

    it('na última etapa mostra tudo, sem aviso', () => {
        render(<Pistas dicas={dicas()} erro={null} onLiberar={vi.fn()} etapaAtual={3} totalDeEtapas={3} />);
        expect(screen.getByText(/CF avisa o estouro/)).toBeInTheDocument();
        expect(screen.queryByText(/mostra a resposta das/)).toBeNull();
    });
});

const guia: Guia = {
    linguagem: 'asm',
    titulo: 'Assembly em 10 minutos',
    secoes: [
        { titulo: 'Registradores', itens: [{ codigo: 'MOV AX, 5', explicacao: 'Põe 5 em AX.' }] },
        { titulo: 'Laços', itens: [{ codigo: 'LOOP SOMA', explicacao: 'Repete.' }] },
    ],
    armadilhas: ['Esquecer de zerar o AX'],
    glossario: [],
};

describe('Guia em acordeão', () => {
    it('lista cada tópico uma vez só (sem índice repetido) e abre uma seção por vez', async () => {
        render(<GuiaDaLinguagem linguagem="asm" tarefa="asm-1" abertoPorPadrao buscar={vi.fn().mockResolvedValue(guia)} />);
        await screen.findByRole('button', { name: /Registradores/ });
        expect(screen.queryByRole('navigation', { name: 'Índice do guia' })).toBeNull();
        expect(screen.getAllByRole('button', { name: /Registradores/ })).toHaveLength(1);
        const registradores = screen.getByRole('button', { name: /Registradores/, expanded: true });
        expect(registradores).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Laços/, expanded: false })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /Laços/, expanded: false }));
        expect(screen.getByRole('button', { name: /Laços/, expanded: true })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Registradores/, expanded: false })).toBeInTheDocument();
    });

    it('no Normal todas as seções começam fechadas e o cabeçalho abre a escolhida', async () => {
        render(<GuiaDaLinguagem linguagem="asm" tarefa="asm-1" abertoPorPadrao={false} buscar={vi.fn().mockResolvedValue(guia)} />);
        const detalhes = document.querySelector('details') as HTMLDetailsElement;
        detalhes.open = true;
        fireEvent(detalhes, new Event('toggle'));
        await screen.findByRole('button', { name: /Laços/ });
        // Normal: tudo fechado até o jogador escolher.
        expect(screen.queryByRole('button', { name: /Registradores/, expanded: true })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: /Laços/ }));
        expect(screen.getByRole('button', { name: /Laços/, expanded: true })).toBeInTheDocument();
    });
});

describe('useEtapaVencida', () => {
    it('avisa a etapa que acabou de passar, e só dentro da mesma tarefa', () => {
        const { result, rerender } = renderHook(({ t, n }) => useEtapaVencida(t, n), { initialProps: { t: 'asm-1', n: 0 } });
        expect(result.current).toBeNull();
        rerender({ t: 'asm-1', n: 1 });
        expect(result.current).toBe(1);
        act(() => rerender({ t: 'asm-2', n: 0 }));
        expect(result.current).toBeNull();
    });
});
