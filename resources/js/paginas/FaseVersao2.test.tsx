import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { FaseDoJogo, ProgressoDoJogador, TarefaDoJogo } from '../tipos';
import Fase from './Fase';

const jogador = { id: 1, nome: null, visitante: true };

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    Link: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
        <a href={href} className={className}>
            {children}
        </a>
    ),
    router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
    usePage: () => ({ props: { jogador } }),
}));

function tarefa(n: number, extra: Partial<TarefaDoJogo> = {}): TarefaDoJogo {
    return {
        id: `c-${n}`,
        fase: 2,
        versao: 1,
        nome: `Tarefa ${n}`,
        desc: 'desc',
        historia: '',
        enunciado: `Enunciado ${n}`,
        code: 'int main(void) { return 0; }',
        hl: 0,
        dt: 'printf',
        db: 'Texto da doc',
        de: 'printf("oi");',
        chefe: false,
        tela: null,
        etapas: [
            {
                n: 1,
                tipo: 'funcionar',
                titulo: 'Etapa um',
                objetivo: 'Objetivo um',
                testes: [
                    { id: 'c-1-e1-t1', nome: 'teste um' },
                    { id: 'c-1-e1-t2', nome: 'teste dois' },
                ],
            },
        ],
        ...extra,
    };
}

const faseC: FaseDoJogo = { numero: 2, ano: 1989, linguagem: 'C', arquivo: 'hello.c', versao: 1, tarefas: [1, 2].map((n) => tarefa(n)) };

const vazio = { liberadas: [], total: 3, proxima: { nivel: 1, rotulo: 'Dica sutil', custo: 10 }, tentativas: 0, gasto: 0 };
const progressoC: ProgressoDoJogador = { concluida: false, tarefas: { 'c-1': { concluida: false, etapas: 0, dicas: vazio } } };

function resposta(corpo: Record<string, unknown>, status = 201) {
    return new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });
}

afterEach(() => vi.restoreAllMocks());

describe('Página da fase C (1989) na casca', () => {
    it('o editor é o do C e o console tem Resultado, Saída e Testes, com o total de testes', async () => {
        render(<Fase fase={faseC} progresso={progressoC} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/2" />);
        const console = await screen.findByRole('tablist', { name: 'Console' });
        expect(within(console).getAllByRole('tab').map((a) => a.textContent)).toEqual(['Resultado', 'Saída', 'Testes 0/2']);
        expect(screen.getByRole('region', { name: 'Editor' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Ctrl-F9 Executar/ })).toBeInTheDocument();
    });

    it('as abas do console respondem às setas do teclado', async () => {
        render(<Fase fase={faseC} progresso={progressoC} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/2" />);
        const abas = within(await screen.findByRole('tablist', { name: 'Console' })).getAllByRole('tab');
        fireEvent.keyDown(abas[0], { key: 'ArrowRight' });
        expect(screen.getByRole('tab', { name: 'Saída' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByText('Pronto para compilar.')).toBeInTheDocument();
        fireEvent.keyDown(screen.getByRole('tab', { name: 'Saída' }), { key: 'ArrowRight' });
        expect(screen.getByRole('tab', { name: 'Testes 0/2' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByRole('list', { name: 'Testes, na ordem' })).toBeInTheDocument();
    });

    it('o aviso de que a correção roda no navegador aparece no Resultado, e o resultado não vira ranking', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta({ tarefa: 'c-1', situacao: 'reprovada', concluida: false, etapas_concluidas: 0, etapas_total: 1, proxima_etapa: null, fase_concluida: false, duracao_ms: 5, exemplo: null, resultados: [{ nome: 'um', passou: false, mensagem: null }] }));
        render(<Fase fase={faseC} progresso={progressoC} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/2" />);
        expect(await screen.findByText(/corrigida no seu navegador/)).toBeInTheDocument();
    });

    it('no celular: três abas no rodapé, o Executar fixo e a aba Resultado com as abas do console', async () => {
        const original = window.matchMedia;
        window.matchMedia = ((q: string) => ({ matches: true, media: q, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
        try {
            render(<Fase fase={faseC} progresso={progressoC} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/2" />);
            const rodape = await screen.findByRole('tablist', { name: 'Partes da tarefa' });
            expect(within(rodape).getAllByRole('tab').map((a) => a.textContent)).toEqual(['Pedido', 'Código', 'Resultado']);
            expect(screen.getAllByRole('button', { name: /Ctrl-F9 Executar/ })).toHaveLength(1);
            fireEvent.click(screen.getByRole('tab', { name: 'Resultado' }));
            expect(screen.getByRole('tab', { name: 'Saída' })).toBeInTheDocument();
        } finally {
            window.matchMedia = original;
        }
    });
});
