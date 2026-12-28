import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { DificuldadeDaFase, FaseDoJogo, ModoDeJogo, ProgressoDaTarefa, ProgressoDoJogador, TarefaDoJogo } from '../tipos';
import Fase from './Fase';

const reload = vi.fn();

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    Link: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
        <a href={href} className={className}>
            {children}
        </a>
    ),
    router: { post: vi.fn(), visit: vi.fn(), reload: (...a: unknown[]) => reload(...a) },
    usePage: () => ({ props: { jogador: { id: 1, nome: null, visitante: true } } }),
}));

function tarefa(n: number, code = 'MOV AX, 1\nEND', testes = [{ id: 't1', nome: 'teste um' }]): TarefaDoJogo {
    return {
        id: `asm-${n}`, fase: 1, versao: 1, nome: `Tarefa ${n}`, desc: 'desc', historia: '', enunciado: `Enunciado ${n}`, code, hl: 0, dt: 'JCXZ', db: 'Texto', de: 'JCXZ FIM', chefe: false, tela: null,
        etapas: [{ n: 1, tipo: 'funcionar', titulo: 'Etapa um', objetivo: 'Objetivo um', testes }],
    };
}

const fase = (code?: string, testes?: { id: string; nome: string }[]): FaseDoJogo => ({ numero: 1, ano: 1985, linguagem: 'Assembly', arquivo: 'hello.asm', versao: 1, tarefas: [1, 2].map((n) => tarefa(n, code, testes)) });

const dicas = { liberadas: [], total: 3, proxima: { nivel: 1, rotulo: 'Dica sutil', custo: 0 }, tentativas: 0, gasto: 0 };

function progresso(modo: ModoDeJogo, extra: Partial<ProgressoDaTarefa> = {}): ProgressoDoJogador {
    return { concluida: false, tarefas: { 'asm-1': { concluida: false, etapas: 0, dicas, modo, etapa: 1, travado: false, ...extra }, 'asm-2': { concluida: false, etapas: 0, dicas, modo, etapa: 1 } } };
}

function dificuldade(modo: ModoDeJogo, tarefaExtra: Record<string, unknown> = {}): DificuldadeDaFase {
    return {
        modo,
        modos: [],
        tarefas: {
            'asm-1': { modo, linguagem: 'asm', tem_conteudo: true, facil: null, desafio_extra: null, guia: modo !== 'dificil', ...tarefaExtra },
            'asm-2': { modo, linguagem: 'asm', tem_conteudo: false, facil: null, desafio_extra: null, guia: false },
        },
    };
}

const facil = {
    visao_geral: 'Somar é como somar a conta do mercado.',
    pre_requisitos: [],
    passos: [{ etapa: 1, titulo: 'Zerar o acumulador', explicacao: 'Comece do zero.', exemplo_minimo: 'XOR AX, AX' }],
    glossario: [],
};

const guiaJson = { modo: 'facil', guia: { linguagem: 'asm', titulo: 'Assembly em 10 minutos', secoes: [], armadilhas: ['Zerar o AX'], glossario: [] } };

function resposta(corpo: unknown, status = 200) {
    return new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });
}

function montar(modo: ModoDeJogo, extras: { dif?: Record<string, unknown>; prog?: Partial<ProgressoDaTarefa>; fase?: FaseDoJogo } = {}) {
    return render(<Fase fase={extras.fase ?? fase()} progresso={progresso(modo, extras.prog)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" dificuldade={dificuldade(modo, extras.dif)} />);
}

beforeEach(() => {
    window.localStorage.clear();
    reload.mockReset();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta(guiaJson));
});
afterEach(() => vi.restoreAllMocks());

describe('Fase no modo Fácil', () => {
    it('mostra o selo, os passos guiados e o guia aberto por padrão', async () => {
        montar('facil', { dif: { facil } });
        expect(screen.getByText(/Fácil/, { selector: '.selo-modo' })).toBeInTheDocument();
        expect(screen.getByRole('region', { name: 'Passo a passo' })).toHaveTextContent('Zerar o acumulador');
        expect(await screen.findByText('Assembly em 10 minutos')).toBeInTheDocument();
        expect(document.querySelector('details.guia')).toHaveAttribute('open');
    });

    it('as pistas são grátis, sem confirmação', async () => {
        montar('facil', { dif: { facil } });
        // A casca guarda as pistas atrás do botão "Pista n/3" do pedido.
        fireEvent.click(screen.getByRole('button', { name: 'Pista 0/3' }));
        expect(screen.getByRole('button', { name: /Ver pista grátis/ })).toBeEnabled();
        expect(screen.queryByText(/Falhas nesta etapa: 0 de 5/)).toBeInTheDocument();
    });

    it('a solução comentada só aparece como botão quando o servidor libera', () => {
        const { unmount } = montar('facil', { dif: { facil }, prog: { falhas_na_etapa: 4, ajuda_final_disponivel: false } });
        expect(screen.queryByRole('button', { name: 'Ver solução comentada' })).not.toBeInTheDocument();
        unmount();
        montar('facil', { dif: { facil }, prog: { falhas_na_etapa: 5, ajuda_final_disponivel: true } });
        expect(screen.getByRole('button', { name: 'Ver solução comentada' })).toBeInTheDocument();
    });

    it('pede a solução ao servidor só depois da confirmação e mostra o que ele mandar', async () => {
        const f = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) =>
            String(url).includes('/solucao') ? resposta({ etapa: 1, solucao: 'XOR AX, AX ; zera', com_ajuda: true, aviso: 'Feita com ajuda.' }) : resposta(guiaJson),
        );
        montar('facil', { dif: { facil }, prog: { falhas_na_etapa: 5, ajuda_final_disponivel: true } });
        fireEvent.click(screen.getByRole('button', { name: 'Ver solução comentada' }));
        expect(f.mock.calls.some(([u]) => String(u).includes('/solucao'))).toBe(false);
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Ver a solução' })));
        expect(await screen.findByText('XOR AX, AX ; zera')).toBeInTheDocument();
    });

    it('depois do envio mostra a explicação do teste e o erro explicado', async () => {
        vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) =>
            String(url).includes('/tentativas')
                ? resposta({
                      tarefa: 'asm-1', situacao: 'reprovada', modo: 'facil', concluida: false, etapas_total: 1, etapas_concluidas: 0, proxima_etapa: null, fase_concluida: false, duracao_ms: 4, exemplo: null,
                      resultados: [{ nome: 'teste um', passou: false, mensagem: 'AX errado', explicacao: 'Confere a soma.', didatico: { sintoma: 'AX veio errado', causa: 'Faltou zerar', como_corrigir: 'Zere AX' } }],
                      estado: { concluida: false, etapas: 0, dicas, modo: 'facil', etapa: 1, travado: true, falhas_na_etapa: 1, ajuda_final_disponivel: false },
                  }, 201)
                : resposta(guiaJson),
        );
        montar('facil', { dif: { facil } });
        fireEvent.click(screen.getByRole('button', { name: /Montar e executar/ }));
        expect(await screen.findByText('Zere AX')).toBeInTheDocument();
        expect(screen.getByText('Confere a soma.')).toBeInTheDocument();
        // O servidor travou a etapa: o seletor desliga e explica.
        await waitFor(() => expect(screen.getByRole('combobox')).toBeDisabled());
        expect(screen.getByText(/vença a etapa para trocar de modo/)).toBeInTheDocument();
    });
});

describe('Fase no modo Normal', () => {
    it('o guia existe, mas fechado e sem buscar; sem passos guiados nem contador', () => {
        const f = vi.spyOn(globalThis, 'fetch');
        montar('normal');
        expect(document.querySelector('details.guia')).not.toHaveAttribute('open');
        expect(f).not.toHaveBeenCalled();
        expect(screen.queryByRole('region', { name: 'Passo a passo' })).not.toBeInTheDocument();
        expect(screen.queryByText(/Tentativas nesta etapa/)).not.toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Solução comentada' })).not.toBeInTheDocument();
    });

    it('a pista pede para tentar antes e confirma o custo', () => {
        montar('normal', { prog: { dicas: { ...dicas, tentativas: 1, proxima: { nivel: 1, rotulo: 'Dica sutil', custo: 10 } } } });
        fireEvent.click(screen.getByRole('button', { name: 'Pista 0/3' }));
        fireEvent.click(screen.getByRole('button', { name: /Pedir pista/ }));
        expect(screen.getByText(/desconta 10 pontos/)).toBeInTheDocument();
    });
});

describe('Fase no modo Difícil', () => {
    it('sem guia, sem pistas, sem passos; com desafio extra e contador de tentativas', () => {
        const f = vi.spyOn(globalThis, 'fetch');
        montar('dificil', { dif: { desafio_extra: 'Faça com poucas instruções.', guia: false }, prog: { tentativas: { usadas: 1, limite: 3, restantes: 2 } } });
        expect(screen.queryByText('Guia da linguagem')).not.toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Pistas' })).not.toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Passo a passo' })).not.toBeInTheDocument();
        expect(screen.getByText(/Faça com poucas instruções/)).toBeInTheDocument();
        expect(screen.getByText('Tentativas nesta etapa: 1 de 3')).toBeInTheDocument();
        expect(f).not.toHaveBeenCalled();
    });

    it('os testes aparecem sem nome e a mensagem não existe', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            resposta({
                tarefa: 'asm-1', situacao: 'reprovada', modo: 'dificil', concluida: false, etapas_total: 1, etapas_concluidas: 0, proxima_etapa: null, fase_concluida: false, duracao_ms: 4, exemplo: null,
                resultados: [{ nome: 'Teste 1', passou: false, mensagem: null }],
                estado: { concluida: false, etapas: 0, dicas, modo: 'dificil', etapa: 1, travado: true, tentativas: { usadas: 1, limite: 3, restantes: 2 } },
            }, 201),
        );
        montar('dificil', { fase: fase('', [{ id: 'e1-t1', nome: 'Teste 1' }]), dif: { guia: false } });
        fireEvent.click(screen.getByRole('button', { name: /Montar e executar/ }));
        expect(await screen.findByText('Tentativas nesta etapa: 1 de 3')).toBeInTheDocument();
        expect(screen.getAllByText('Teste 1').length).toBeGreaterThan(0);
        expect(screen.queryByText('teste um')).not.toBeInTheDocument();
    });

    it('com as tentativas zeradas, Executar fica desligado e nada vai ao servidor', () => {
        const f = vi.spyOn(globalThis, 'fetch');
        montar('dificil', { dif: { guia: false }, prog: { tentativas: { usadas: 3, limite: 3, restantes: 0 } } });
        const executar = screen.getByRole('button', { name: /Montar e executar/ });
        expect(executar).toBeDisabled();
        fireEvent.click(executar);
        expect(f).not.toHaveBeenCalled();
        expect(screen.getByText(/As tentativas desta etapa acabaram/)).toBeInTheDocument();
    });

    it('as tentativas esgotadas viram um aviso e o estado é buscado de novo no servidor', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta({ situacao: 'sem_tentativas', mensagem: 'As tentativas desta etapa acabaram.' }, 422));
        montar('dificil', { dif: { guia: false } });
        fireEvent.click(screen.getByRole('button', { name: /Montar e executar/ }));
        expect(await screen.findByText('Acabaram as tentativas desta etapa.')).toBeInTheDocument();
        expect(reload).toHaveBeenCalled();
    });
});

describe('Seletor de modo', () => {
    it('troca de modo no servidor, com a tarefa, e pede a página de novo', async () => {
        const f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta({ modo: 'dificil' }));
        montar('normal');
        await act(async () => fireEvent.change(screen.getByRole('combobox'), { target: { value: 'dificil' } }));
        const [url, init] = f.mock.calls[0];
        expect(url).toBe('/modo');
        expect(JSON.parse(String(init?.body))).toEqual({ modo: 'dificil', tarefa: 'asm-1' });
        await waitFor(() => expect(reload).toHaveBeenCalled());
    });

    it('se o servidor recusa (etapa iniciada), mostra o motivo e não recarrega', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta({ erro: 'travado', mensagem: 'Esta etapa já foi iniciada no modo Fácil.' }, 409));
        montar('facil', { dif: { facil } });
        await act(async () => fireEvent.change(screen.getByRole('combobox'), { target: { value: 'dificil' } }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Esta etapa já foi iniciada no modo Fácil.');
        expect(reload).not.toHaveBeenCalled();
    });

    it('com a etapa iniciada o seletor já vem desligado', () => {
        montar('facil', { dif: { facil }, prog: { travado: true } });
        expect(screen.getByRole('combobox')).toBeDisabled();
    });
});

describe('Resumo da tarefa', () => {
    it('mostra o modo e os pontos quando a tarefa fecha', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            resposta({
                tarefa: 'asm-1', situacao: 'aprovada', modo: 'dificil', concluida: true, etapas_total: 1, etapas_concluidas: 1, proxima_etapa: null, fase_concluida: false, duracao_ms: 4, exemplo: null,
                resultados: [{ nome: 'Teste 1', passou: true, mensagem: null }],
                resumo: { modo: 'dificil', pontos: 170, com_ajuda: false, custo_dicas: 0, tentativas: 2, multiplicador: 1.5 },
                estado: { concluida: true, etapas: 1, dicas, modo: 'dificil', etapa: 1, travado: false, pontos: 170 },
            }, 201),
        );
        montar('dificil', { fase: fase('', [{ id: 'e1-t1', nome: 'Teste 1' }]), dif: { guia: false } });
        fireEvent.click(screen.getByRole('button', { name: /Montar e executar/ }));
        expect(await screen.findByText('170 pontos')).toBeInTheDocument();
        expect(screen.getByRole('region', { name: 'Resumo da tarefa' })).toHaveTextContent('Difícil');
    });
});

describe('Sem dados de dificuldade (páginas antigas)', () => {
    it('funciona como o Normal de sempre', () => {
        render(<Fase fase={fase()} progresso={null} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" />);
        expect(screen.getByText('Enunciado 1')).toBeInTheDocument();
    });
});
