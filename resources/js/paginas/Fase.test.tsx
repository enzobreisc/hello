import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
    router: { post: vi.fn(), visit: vi.fn() },
    usePage: () => ({ props: { jogador } }),
}));

function tarefa(n: number, extra: Partial<TarefaDoJogo> = {}): TarefaDoJogo {
    return {
        id: `asm-${n}`,
        fase: 1,
        versao: 1,
        nome: `Tarefa ${n}`,
        desc: 'desc',
        historia: 'Uma história.',
        enunciado: `Enunciado ${n}`,
        code: 'MOV AX, 1\nEND',
        hl: 0,
        dt: 'JCXZ',
        db: 'Texto da doc',
        de: 'JCXZ FIM',
        chefe: n === 5,
        tela: null,
        etapas: [{ n: 1, tipo: 'funcionar', titulo: 'Etapa um', objetivo: 'Objetivo um', testes: [{ id: 't1', nome: 'teste um' }] }],
        ...extra,
    };
}

const fase: FaseDoJogo = { numero: 1, ano: 1985, linguagem: 'Assembly', arquivo: 'hello.asm', versao: 1, tarefas: [1, 2, 3, 4, 5].map((n) => tarefa(n)) };

const vazio = { liberadas: [], total: 3, proxima: { nivel: 1, rotulo: 'Dica sutil', custo: 10 }, tentativas: 0, gasto: 0 };
const progresso = (feitas: number): ProgressoDoJogador => ({
    concluida: feitas === 5,
    tarefas: Object.fromEntries(fase.tarefas.map((t, i) => [t.id, { concluida: i < feitas, etapas: i < feitas ? 1 : 0, dicas: vazio }])),
});

function resposta(corpo: Record<string, unknown>, status = 201) {
    return new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });
}

const base = { tarefa: 'asm-1', etapas_total: 1, proxima_etapa: null, fase_concluida: false, duracao_ms: 5, exemplo: null };

beforeEach(() => {
    window.localStorage.clear();
});
afterEach(() => vi.restoreAllMocks());

describe('Página da fase (Assembly)', () => {
    it('mostra a tarefa, as 5 tarefas da lista e o progresso', () => {
        render(<Fase fase={fase} progresso={progresso(2)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" />);
        // Um segmento por tarefa na barra de cima: as duas primeiras feitas, a terceira à frente.
        const segmentos = within(screen.getByRole('navigation', { name: 'Tarefas da fase' })).getAllByRole('button');
        expect(segmentos).toHaveLength(5);
        expect(segmentos[0]).toHaveAccessibleName(/concluída/);
        expect(segmentos[2]).toHaveAttribute('aria-current', 'true');
        // Abre na primeira tarefa que falta.
        expect(screen.getByText('Enunciado 3')).toBeInTheDocument();
        expect(screen.getByText('tarefa 3 de 5')).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Tarefa 3' })).toBeInTheDocument();
    });

    it('cada fase tem um main e um h1 com o nome da fase, para o leitor de tela', () => {
        render(<Fase fase={fase} progresso={progresso(0)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" />);
        expect(screen.getByRole('main')).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 1, name: 'Fase 1 · Assembly' })).toBeInTheDocument();
        // O h1 da fase fica na barra de cima; o main contém o pedido, o editor e o console.
        expect(within(screen.getByRole('main')).getByRole('region', { name: 'Editor' })).toBeInTheDocument();
    });

    it('executa, mostra o resultado por teste e libera a próxima tarefa', async () => {
        const espiao = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            resposta({ ...base, situacao: 'aprovada', concluida: true, etapas_concluidas: 1, resultados: [{ nome: 'teste um', passou: true, mensagem: null }] }),
        );
        render(<Fase fase={fase} progresso={progresso(0)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" />);
        fireEvent.click(screen.getByRole('button', { name: /Montar e executar/ }));
        expect(await screen.findByText('Todos os 1 testes passaram. Tarefa concluída.')).toBeInTheDocument();
        const corpo = JSON.parse(String(espiao.mock.calls[0][1]?.body)) as { codigo: string; chave: string };
        expect(corpo.codigo).toContain('MOV AX, 1');
        expect(corpo.chave).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Próxima tarefa' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Próxima tarefa' }));
        expect(screen.getByText('Enunciado 2')).toBeInTheDocument();
    });

    it('limite de envios desliga o botão e conta os segundos', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': '7' } }));
        render(<Fase fase={fase} progresso={progresso(0)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" />);
        fireEvent.click(screen.getByRole('button', { name: /Montar e executar/ }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Espere 7 s');
        expect(screen.getByRole('button', { name: /Espere 7 s/ })).toBeDisabled();
    });

    it('correção indisponível aparece como aviso, sem tratar como erro do jogador', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta({ situacao: 'indisponivel', mensagem: 'A correção desta fase ainda não está disponível.' }, 503));
        render(<Fase fase={fase} progresso={progresso(0)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" />);
        fireEvent.click(screen.getByRole('button', { name: /Montar e executar/ }));
        expect(await screen.findByText('Correção indisponível.')).toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('ao fechar as 5 tarefas, "Fechar a fase" leva à viagem', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            resposta({ ...base, tarefa: 'asm-5', situacao: 'aprovada', concluida: true, etapas_concluidas: 1, fase_concluida: true, resultados: [{ nome: 'teste um', passou: true, mensagem: null }] }),
        );
        render(<Fase fase={fase} progresso={progresso(4)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" />);
        expect(screen.getByText('tarefa 5 de 5')).toBeInTheDocument();
        expect(screen.getByText('desafio de fase')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /Montar e executar/ }));
        const link = await screen.findByRole('link', { name: 'Fechar a fase' });
        expect(link).toHaveAttribute('href', '/viagem/1');
    });

    it('ao recarregar com as 5 tarefas feitas, abre no desafio e oferece "Fechar a fase"', () => {
        render(<Fase fase={fase} progresso={progresso(5)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" />);
        expect(screen.getByText('tarefa 5 de 5')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Fechar a fase' })).toHaveAttribute('href', '/viagem/1');
    });

    it('com a fase completa, "Fechar a fase" aparece em qualquer tarefa aberta', () => {
        render(<Fase fase={fase} progresso={progresso(5)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" />);
        fireEvent.click(screen.getByRole('button', { name: /Tarefa 2/ }));
        expect(screen.getByText('tarefa 2 de 5')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Fechar a fase' })).toHaveAttribute('href', '/viagem/1');
    });

    it('pede pista com confirmação e mostra o texto liberado', async () => {
        const espiao = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            resposta({ nivel: 1, dicas: { ...vazio, tentativas: 1, gasto: 10, proxima: null, liberadas: [{ nivel: 1, rotulo: 'Dica sutil', custo: 10, texto: 'Olhe o CX.' }] } }),
        );
        const p = progresso(0);
        p.tarefas['asm-1'].dicas.tentativas = 1;
        render(<Fase fase={fase} progresso={p} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" />);
        fireEvent.click(screen.getByRole('button', { name: 'Pista 0/3' }));
        fireEvent.click(screen.getByRole('button', { name: /Pedir pista/ }));
        expect(espiao).not.toHaveBeenCalled();
        await act(async () => fireEvent.click(screen.getByRole('button', { name: /Liberar/ })));
        expect(await screen.findByText('Olhe o CX.')).toBeInTheDocument();
        expect(espiao.mock.calls[0][0]).toBe('/tarefas/asm-1/pistas');
    });

    it('abre a doc de ajuda com o dt, o db e o de', () => {
        render(<Fase fase={fase} progresso={progresso(0)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" />);
        fireEvent.click(screen.getByRole('button', { name: 'Abrir o manual' }));
        expect(screen.getByRole('dialog', { name: 'JCXZ' })).toHaveTextContent('Texto da doc');
        fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('o botão de executar está sempre à mão e o código inicial volta com um clique', async () => {
        render(<Fase fase={fase} progresso={progresso(0)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" />);
        await waitFor(() => expect(screen.getByTestId('editor')).toBeInTheDocument());
        const voltar = screen.getByRole('button', { name: /Voltar ao código inicial/ });
        expect(voltar).toBeDisabled();
    });

    it('voltar ao código inicial pede confirmação antes de apagar o que foi escrito', async () => {
        window.localStorage.setItem('hello:codigo:asm-1:v1', 'MOV AX, 99');
        render(<Fase fase={fase} progresso={progresso(0)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" />);
        await waitFor(() => expect(screen.getByTestId('editor')).toBeInTheDocument());
        const voltar = screen.getByRole('button', { name: /Voltar ao código inicial/ });
        expect(voltar).toBeEnabled();
        fireEvent.click(voltar);
        // Cancelar não apaga nada.
        fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
        expect(window.localStorage.getItem('hello:codigo:asm-1:v1')).toBe('MOV AX, 99');
        fireEvent.click(screen.getByRole('button', { name: /Voltar ao código inicial/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Apagar e voltar' }));
        expect(window.localStorage.getItem('hello:codigo:asm-1:v1')).toBeNull();
        expect(screen.getByRole('button', { name: /Voltar ao código inicial/ })).toBeDisabled();
    });

    it('o console tem Resultado, Saída e Registradores, com setas entre as abas', () => {
        render(<Fase fase={fase} progresso={progresso(0)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" />);
        const abas = within(screen.getByRole('tablist', { name: 'Console' })).getAllByRole('tab');
        expect(abas.map((a) => a.textContent)).toEqual(['Resultado', 'Saída', 'Registradores']);
        expect(abas[0]).toHaveAttribute('aria-selected', 'true');
        fireEvent.keyDown(abas[0], { key: 'ArrowRight' });
        expect(screen.getByRole('tab', { name: 'Saída' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByText('Execute o programa para ver o que ele imprime.')).toBeInTheDocument();
    });

    it('o resultado aparece no console, com o n/m na aba', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            resposta({ ...base, situacao: 'reprovada', concluida: false, etapas_concluidas: 0, resultados: [{ nome: 'um', passou: true, mensagem: null }, { nome: 'dois', passou: false, mensagem: 'AX terminou com 0' }] }),
        );
        render(<Fase fase={fase} progresso={progresso(0)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" />);
        fireEvent.click(screen.getByRole('button', { name: /Montar e executar/ }));
        expect(await screen.findByRole('tab', { name: 'Resultado 1/2' })).toBeInTheDocument();
        expect(within(screen.getByRole('region', { name: 'Console' })).getByText('1 de 2 testes passaram.')).toBeInTheDocument();
    });

    it('no celular: três abas no rodapé, o Executar fixo e o envio leva à aba Resultado', async () => {
        const original = window.matchMedia;
        window.matchMedia = ((q: string) => ({ matches: true, media: q, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
        try {
            vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta({ ...base, situacao: 'reprovada', concluida: false, etapas_concluidas: 0, resultados: [{ nome: 'um', passou: false, mensagem: null }] }));
            render(<Fase fase={fase} progresso={progresso(0)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" />);
            const rodape = screen.getByRole('tablist', { name: 'Partes da tarefa' });
            expect(within(rodape).getAllByRole('tab').map((a) => a.textContent)).toEqual(['Pedido', 'Código', 'Resultado']);
            expect(screen.getByRole('tab', { name: 'Pedido' })).toHaveAttribute('aria-selected', 'true');
            // Na aba Pedido não há código à vista: o ▶ Executar fixo só aparece nas outras duas.
            expect(screen.queryByRole('button', { name: /Montar e executar/ })).toBeNull();
            fireEvent.click(screen.getByRole('tab', { name: 'Código' }));
            expect(screen.getAllByRole('button', { name: /Montar e executar/ })).toHaveLength(1);
            fireEvent.click(screen.getByRole('button', { name: /Montar e executar/ }));
            await waitFor(() => expect(screen.getByRole('tab', { name: 'Resultado' })).toHaveAttribute('aria-selected', 'true'));
            fireEvent.click(screen.getByRole('tab', { name: 'Código' }));
            expect(screen.getByRole('tabpanel', { name: 'Código' })).toBeVisible();
            expect(await screen.findByText('0 de 1 testes passaram.')).toBeInTheDocument();
        } finally {
            window.matchMedia = original;
        }
    });
});

describe('Página da fase (IA): a partida do agente', () => {
    const faseIa: FaseDoJogo = {
        numero: 6,
        ano: 2026,
        linguagem: 'Agentes de IA',
        arquivo: 'hello.md',
        versao: 1,
        tarefas: [1, 2, 3, 4, 5].map((n) => tarefa(n, { id: `md-${n}`, fase: 6, tela: { hora: '17:40', tok: '8.700', ags: [] } })),
    };

    it('a aba Execução do agente pede a partida real e mostra os passos; o aviso de gravação vai para a aba Cota', async () => {
        const eventos = [
            ['inicio', { origem: 'gravada', modelo: 'm', cenario: 'incidente-login', passos_max: 6, gravado_em: '2026-12-22' }],
            ['aviso', { codigo: 'sem_chave', mensagem: 'Sem chave neste servidor. Você está vendo uma execução gravada.' }],
            ['passo', { n: 1 }],
            ['ferramenta', { n: 1, nome: 'listar_arquivos', argumentos: [] }],
            ['resultado', { n: 1, nome: 'listar_arquivos', permitida: true, texto: 'src/', motivo: null }],
            ['fim', { origem: 'gravada', modelo: 'm', passos: 1, tokens_entrada: 10, tokens_saida: 5, estado: 'concluida', relato: '', custo: 0 }],
        ] as const;
        const corpo = eventos.map(([t, d]) => `event: ${t}\ndata: ${JSON.stringify(d)}\n\n`).join('');
        const espiao = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(corpo, { status: 200, headers: { 'Content-Type': 'text/event-stream' } }));
        vi.stubGlobal('matchMedia', (c: string) => ({ matches: true, media: c, addEventListener: () => undefined, removeEventListener: () => undefined }));

        render(<Fase fase={faseIa} progresso={progresso(0)} limites={{ tentativas_por_minuto: 30 }} proxima="/final" />);
        fireEvent.click(screen.getByRole('tab', { name: 'Execução do agente', hidden: true }));
        fireEvent.click(screen.getByRole('button', { name: 'Ver o agente trabalhar', hidden: true }));

        expect(await screen.findByText('listar_arquivos')).toBeInTheDocument();
        expect(screen.queryByText(/Você está vendo uma execução gravada/)).toBeNull();
        fireEvent.click(screen.getByRole('tab', { name: /^Cota/, hidden: true }));
        expect(await screen.findByText(/Você está vendo uma execução gravada/)).toBeInTheDocument();
        // A partida sobrevive à troca de aba.
        fireEvent.click(screen.getByRole('tab', { name: 'Execução do agente', hidden: true }));
        expect(await screen.findByText('listar_arquivos')).toBeInTheDocument();
        expect(espiao.mock.calls[0][0]).toBe('/agentes/partida');
        vi.unstubAllGlobals();
    });
});

describe('Página da fase (SQL): a casca comum, com a tabela e o plano como abas do console', () => {
    const faseSql: FaseDoJogo = {
        numero: 4,
        ano: 2005,
        linguagem: 'SQL',
        arquivo: 'hello.sql',
        versao: 1,
        tarefas: [1, 2, 3, 4, 5].map((n) => tarefa(n, { id: `sql-${n}`, fase: 4, code: 'SELECT 1;' })),
    };

    it('executar e a consulta inicial ficam no editor; o manual fica no pedido; o início, na barra', () => {
        render(<Fase fase={faseSql} progresso={progresso(0)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/4" />);
        expect(screen.getByRole('region', { name: 'Editor' })).toContainElement(screen.getByRole('button', { name: /Executar/ }));
        expect(screen.getByRole('region', { name: 'Editor' })).toContainElement(screen.getByRole('button', { name: /Voltar ao código inicial/ }));
        expect(screen.getByRole('region', { name: 'Pedido' })).toContainElement(screen.getByRole('button', { name: 'Manual do banco' }));
        expect(screen.getByRole('link', { name: 'Sair' })).toHaveAttribute('href', '/');
    });

    it('o console tem Resultado, Tabela e Plano; a tabela e o plano do EXPLAIN são abas', () => {
        render(<Fase fase={faseSql} progresso={progresso(0)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/4" />);
        const abas = within(screen.getByRole('tablist', { name: 'Console' })).getAllByRole('tab');
        expect(abas.map((a) => a.textContent)).toEqual(['Resultado', 'Tabela', 'Plano']);
        fireEvent.click(screen.getByRole('tab', { name: 'Plano' }));
        expect(screen.getByText('Execute um EXPLAIN para ver o plano de execução.')).toBeInTheDocument();
    });
});

describe('Página da fase (JavaScript): o navegador e o console são abas do console', () => {
    const faseJs: FaseDoJogo = {
        numero: 5,
        ano: 2015,
        linguagem: 'JavaScript',
        arquivo: 'hello.js',
        versao: 1,
        tarefas: [1, 2, 3, 4, 5].map((n) => tarefa(n, { id: `js-${n}`, fase: 5, code: 'const a = 1;' })),
    };

    it('o console tem Resultado, Página e Console; a página de testes e o log do código são abas', async () => {
        render(<Fase fase={faseJs} progresso={progresso(0)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/5" />);
        const abas = within(await screen.findByRole('tablist', { name: 'Console' })).getAllByRole('tab');
        expect(abas.map((a) => a.textContent)).toEqual(['Resultado', 'Página', 'Console']);
        fireEvent.click(screen.getByRole('tab', { name: 'Página' }));
        expect(screen.getByText(/Aperte Rodar para ver os/)).toBeInTheDocument();
        fireEvent.click(screen.getByRole('tab', { name: 'Console' }));
        expect(screen.getByRole('log', { name: 'Console' })).toHaveTextContent('aguardando você rodar');
    });
});
