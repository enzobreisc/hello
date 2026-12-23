import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import DocDeAjuda from './DocDeAjuda';
import Etapas from './Etapas';
import ExecucaoDoAgente from './ExecucaoDoAgente';
import Pistas, { tentativasQueFaltam } from './Pistas';
import Resultados from './Resultados';
import TabelaDeResultado from './TabelaDeResultado';
import type { RespostaDaTentativa, ResumoDePistas, TarefaDoJogo } from '../tipos';

const tarefa: TarefaDoJogo = {
    id: 'asm-1',
    fase: 1,
    versao: 1,
    nome: 'Somar',
    desc: 'x',
    historia: 'h',
    enunciado: 'e',
    code: '',
    hl: 0,
    dt: 'dt',
    db: 'db',
    de: 'de',
    chefe: false,
    tela: null,
    etapas: [
        { n: 1, tipo: 'funcionar', titulo: 'Fazer somar', objetivo: 'Some tudo.', testes: [{ id: 'a', nome: 'soma' }, { id: 'b', nome: 'passo de 2' }] },
        { n: 2, tipo: 'borda', titulo: 'Lista vazia', objetivo: 'Aceite vazia.', testes: [{ id: 'c', nome: 'vazia' }] },
        { n: 3, tipo: 'robustez', titulo: 'Estouro', objetivo: 'Trave.', testes: [{ id: 'd', nome: 'trava' }] },
    ],
};

const resposta = (extra: Partial<RespostaDaTentativa> = {}): RespostaDaTentativa => ({
    tarefa: 'asm-1',
    situacao: 'reprovada',
    concluida: false,
    etapas_total: 3,
    etapas_concluidas: 1,
    proxima_etapa: null,
    fase_concluida: false,
    duracao_ms: 12,
    exemplo: null,
    resultados: [
        { nome: 'soma', passou: true, mensagem: null },
        { nome: 'passo de 2', passou: true, mensagem: null },
        { nome: 'vazia', passou: false, mensagem: 'AX não terminou com o valor esperado.' },
        { nome: 'trava', passou: false, mensagem: null },
    ],
    ...extra,
});

describe('Resultados', () => {
    it('mostra nome, se passou e a mensagem, agrupados por etapa', () => {
        render(<Resultados tarefa={tarefa} resposta={resposta()} />);
        expect(screen.getByRole('status')).toHaveTextContent('2 de 4 testes passaram.');
        expect(screen.getByRole('heading', { name: 'Etapa 2: Lista vazia' })).toBeInTheDocument();
        const falhou = screen.getByText('vazia').closest('li')!;
        expect(falhou).toHaveClass('falhou');
        expect(within(falhou).getByText('AX não terminou com o valor esperado.')).toBeInTheDocument();
        expect(within(falhou).getByText(': não passou')).toBeInTheDocument();
    });
    it('tarefa concluída diz que todos passaram', () => {
        render(<Resultados tarefa={tarefa} resposta={resposta({ concluida: true, resultados: resposta().resultados.map((r) => ({ ...r, passou: true })) })} />);
        expect(screen.getByRole('status')).toHaveTextContent('Todos os 4 testes passaram. Tarefa concluída.');
    });
});

describe('Etapas', () => {
    it('marca a etapa que vem agora e mostra o objetivo dela', () => {
        render(<Etapas tarefa={tarefa} indice={0} total={5} concluidas={1} tarefaConcluida={false} />);
        expect(screen.getByText('Tarefa 1 de 5')).toBeInTheDocument();
        expect(screen.getByText('Aceite vazia.')).toBeInTheDocument();
        expect(screen.getByRole('list', { name: '1 de 3 etapas concluídas' })).toBeInTheDocument();
        expect(screen.getByText('Lista vazia').closest('li')).toHaveAttribute('aria-current', 'step');
    });
    it('a quinta é o desafio de fase', () => {
        render(<Etapas tarefa={{ ...tarefa, chefe: true }} indice={4} total={5} concluidas={0} tarefaConcluida={false} />);
        expect(screen.getByText('desafio de fase')).toBeInTheDocument();
    });
});

const dicas = (extra: Partial<ResumoDePistas> = {}): ResumoDePistas => ({
    liberadas: [],
    total: 3,
    proxima: { nivel: 1, rotulo: 'Dica sutil', custo: 10 },
    tentativas: 1,
    gasto: 0,
    ...extra,
});

describe('Pistas', () => {
    it('pede confirmação antes de liberar e libera uma por vez', async () => {
        const liberar = vi.fn().mockResolvedValue(undefined);
        render(<Pistas dicas={dicas()} erro={null} onLiberar={liberar} />);
        fireEvent.click(screen.getByRole('button', { name: /Pedir pista: dica sutil/ }));
        expect(liberar).not.toHaveBeenCalled();
        expect(screen.getByText(/desconta 10 pontos/)).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /Liberar/ }));
        await waitFor(() => expect(liberar).toHaveBeenCalledTimes(1));
    });
    it('cancelar não libera nada', () => {
        const liberar = vi.fn();
        render(<Pistas dicas={dicas()} erro={null} onLiberar={liberar} />);
        fireEvent.click(screen.getByRole('button', { name: /Pedir pista/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
        expect(liberar).not.toHaveBeenCalled();
    });
    it('sem tentativas suficientes o botão fica desligado e explica por quê', () => {
        const d = dicas({ tentativas: 0 });
        expect(tentativasQueFaltam(d)).toBe(1);
        render(<Pistas dicas={d} erro={null} onLiberar={vi.fn()} />);
        expect(screen.getByRole('button', { name: /Pedir pista/ })).toBeDisabled();
        expect(screen.getByText('Envie mais uma tentativa antes de pedir esta pista.')).toBeInTheDocument();
    });
    it('mostra as já liberadas e some sem pistas na tarefa', () => {
        const { container, rerender } = render(<Pistas dicas={dicas({ liberadas: [{ nivel: 1, rotulo: 'Dica sutil', custo: 10, texto: 'Olhe o CX.' }], gasto: 10, proxima: null })} erro="falhou" onLiberar={vi.fn()} />);
        expect(screen.getByText('Olhe o CX.')).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent('falhou');
        rerender(<Pistas dicas={dicas({ total: 0, proxima: null })} erro={null} onLiberar={vi.fn()} />);
        expect(container).toBeEmptyDOMElement();
    });
});

describe('Pistas em tarefa concluída', () => {
    it('não oferece pista nova; as já abertas continuam para reler', () => {
        const aberta = [{ nivel: 1, rotulo: 'Dica sutil', custo: 10, texto: 'Olhe o CX.' }];
        const { rerender } = render(<Pistas dicas={dicas({ liberadas: aberta, gasto: 10 })} erro={null} onLiberar={vi.fn()} concluida />);
        expect(screen.getByText('Olhe o CX.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Pedir pista/ })).not.toBeInTheDocument();
        rerender(<Pistas dicas={dicas()} erro={null} onLiberar={vi.fn()} concluida />);
        expect(screen.queryByRole('region', { name: 'Pistas' })).not.toBeInTheDocument();
    });
});

describe('DocDeAjuda', () => {
    it('é um diálogo com o foco no botão de fechar, e Esc fecha', () => {
        const fechar = vi.fn();
        render(<DocDeAjuda titulo="JCXZ" texto="texto" exemplo="MOV AX" cabecalho="MANUAL" rotuloFechar="Fechar o manual" onFechar={fechar} />);
        expect(screen.getByRole('dialog', { name: 'JCXZ' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Fechar o manual' })).toHaveFocus();
        fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
        expect(fechar).toHaveBeenCalled();
    });
    it('Tab não escapa do diálogo', () => {
        render(<DocDeAjuda titulo="t" texto="x" exemplo="" cabecalho="c" rotuloFechar="Fechar" onFechar={vi.fn()} />);
        const botao = screen.getByRole('button', { name: 'Fechar' });
        expect(fireEvent.keyDown(botao, { key: 'Tab' })).toBe(false);
    });
});

describe('Tabela de resultado do SQL', () => {
    it('mostra colunas e linhas; o plano do EXPLAIN vira bloco monoespaçado', () => {
        render(<TabelaDeResultado rotulo="Plano" tabela={{ cols: [{ t: 'QUERY PLAN' }], lin: [{ cs: [{ t: 'Seq Scan on pedidos' }] }] }} />);
        expect(screen.getByRole('region', { name: 'Plano' })).toHaveClass('plano');
        expect(screen.getByRole('columnheader', { name: 'QUERY PLAN' })).toBeInTheDocument();
        expect(screen.getByText('Seq Scan on pedidos')).toBeInTheDocument();
    });
    it('sem linhas diz isso', () => {
        render(<TabelaDeResultado rotulo="R" tabela={{ cols: [{ t: 'a' }], lin: [] }} />);
        expect(screen.getByText('Nenhuma linha.')).toBeInTheDocument();
    });
});

describe('Execução do agente', () => {
    it('lista passos, ferramentas e custo, e anuncia o andamento', () => {
        render(
            <ExecucaoDoAgente
                aoVivo
                execucao={{ passos: [{ n: 1, tipo: 'ferramenta', ferramenta: 'ler_arquivo', argumentos: 'src/a.ts', resultado: 'ok' }], tokens: { entrada: 800, saida: 200 }, custo: 0 }}
            />,
        );
        expect(screen.getByText(/1 passo · 1\.000 de 10\.000 tokens · custo US\$ 0,0000/)).toBeInTheDocument();
        expect(screen.getByText('ler_arquivo')).toBeInTheDocument();
        expect(screen.getByText(/o agente está trabalhando/)).toBeInTheDocument();
        expect(screen.getByRole('list')).toHaveAttribute('aria-live', 'polite');
    });
    it('avisa quando é uma execução gravada', () => {
        render(<ExecucaoDoAgente execucao={{ passos: [], gravada: true, concluida: true }} />);
        expect(screen.getByRole('status')).toHaveTextContent('execução gravada');
    });
});
