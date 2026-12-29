import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { props } from '../componentes/inertiaFalso';
import Passeio from './Passeio';
import type { ConteudoDoPasseio } from './Passeio';

vi.mock('@inertiajs/react', async () => (await import('../componentes/inertiaFalso')).falso);

const passeio: ConteudoDoPasseio = {
    id: 'asm-1',
    titulo: 'Somar as vendas da semana',
    em_uma_frase: 'O programa soma os ingressos vendidos.',
    codigo: 'DADOS SEGMENT\nNUMS DW 12, 7\n\nXOR AX, AX\nADD AX, [SI]\nEND INICIO\n',
    blocos: [
        { linhas: [1, 2], titulo: 'Guardar os números', explica: 'Aqui ficam as vendas.' },
        { linhas: [4, 4], titulo: 'Zerar o total', explica: 'Como apertar o C da calculadora.' },
        { linhas: [5, 6], titulo: 'Somar e terminar', explica: 'Soma e fecha.' },
    ],
    executar: { saida: 'AX = 19', o_que_mudou: 'O contador mostra 19 ingressos.' },
    glossario: [{ termo: 'registrador', definicao: 'Uma gaveta minúscula do processador.' }],
};

function montar(extra: Partial<Parameters<typeof Passeio>[0]> = {}) {
    return render(<Passeio passeio={passeio} fase={{ numero: 1, ano: 1985, linguagem: 'Assembly', arquivo: 'hello.asm' }} posicao={{ n: 2, total: 5 }} anterior="asm-1" concluido={false} {...extra} />);
}

function respostaDoServidor(destino: { tipo: string; destino: string }, ok = true) {
    return vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(destino), { status: ok ? 200 : 500, headers: { 'Content-Type': 'application/json' } }));
}

const visitar = vi.fn();

beforeEach(async () => {
    props.current = { jogador: { nome: null, visitante: true } };
    const { router } = await import('@inertiajs/react');
    (router.visit as unknown as ReturnType<typeof vi.fn>).mockImplementation(visitar);
    visitar.mockClear();
});
afterEach(() => vi.restoreAllMocks());

describe('Passeio', () => {
    it('mostra o código pronto com linhas numeradas e o primeiro bloco em destaque', () => {
        const { container } = montar();
        expect(screen.getByRole('heading', { level: 1, name: 'Somar as vendas da semana' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Guardar os números' })).toBeInTheDocument();
        expect(container.querySelectorAll('.passeio-linha')).toHaveLength(6);
        const emDestaque = [...container.querySelectorAll('.passeio-linha[data-atual="sim"]')].map((l) => l.querySelector('.passeio-num')?.textContent);
        expect(emDestaque).toEqual(['1', '2']);
    });

    it('navega pelos blocos nos dois sentidos e o destaque acompanha', () => {
        const { container } = montar();
        const anterior = screen.getByRole('button', { name: 'Bloco anterior' });
        expect(anterior).toBeDisabled();

        fireEvent.click(screen.getByRole('button', { name: 'Próximo bloco' }));
        expect(screen.getByRole('heading', { level: 2, name: 'Zerar o total' })).toBeInTheDocument();
        expect(container.querySelectorAll('.passeio-linha[data-atual="sim"]')).toHaveLength(1);
        expect(screen.getByText(/Bloco 2 de 3/)).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Bloco anterior' }));
        expect(screen.getByRole('heading', { level: 2, name: 'Guardar os números' })).toBeInTheDocument();
    });

    it('só depois do último bloco aparece Executar, no lugar de Próximo bloco', () => {
        montar();
        expect(screen.queryByRole('button', { name: 'Executar' })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Próximo bloco' }));
        fireEvent.click(screen.getByRole('button', { name: 'Próximo bloco' }));
        expect(screen.queryByRole('button', { name: 'Próximo bloco' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Executar' })).toBeInTheDocument();
    });

    async function ateExecutar(destino = { tipo: 'tarefa', destino: '/passeio/asm-3' }) {
        const f = respostaDoServidor(destino);
        montar();
        fireEvent.click(screen.getByRole('button', { name: 'Próximo bloco' }));
        fireEvent.click(screen.getByRole('button', { name: 'Próximo bloco' }));
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Executar' }));
        });
        return f;
    }

    it('Executar mostra a saída e o que mudou numa região com aria-live, e grava a conclusão', async () => {
        const f = await ateExecutar();
        const regiao = screen.getByRole('region', { name: 'Resultado da execução' });
        expect(regiao).toHaveAttribute('aria-live', 'polite');
        expect(regiao).toHaveTextContent('AX = 19');
        expect(regiao).toHaveTextContent('O contador mostra 19 ingressos.');
        expect(f).toHaveBeenCalledWith('/passeio/asm-1/concluir', expect.objectContaining({ method: 'POST' }));
    });

    it('Próxima tarefa leva ao destino que o servidor mandou', async () => {
        await ateExecutar();
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Próxima tarefa' }));
        });
        expect(visitar).toHaveBeenCalledWith('/passeio/asm-3');
    });

    it('ao fechar a quinta tarefa, o botão leva à viagem de época', async () => {
        await ateExecutar({ tipo: 'viagem', destino: '/viagem/1?passeio=1' });
        const botao = screen.getByRole('button', { name: 'Viajar para a próxima época' });
        await act(async () => {
            fireEvent.click(botao);
        });
        expect(visitar).toHaveBeenCalledWith('/viagem/1?passeio=1');
    });

    it('depois da última época, o botão leva ao final', async () => {
        await ateExecutar({ tipo: 'final', destino: '/final?passeio=1' });
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Ver o final' }));
        });
        expect(visitar).toHaveBeenCalledWith('/final?passeio=1');
    });

    it('se guardar falhar, avisa e deixa tentar de novo sem perder o resultado', async () => {
        const f = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('{}', { status: 500 }));
        montar();
        fireEvent.click(screen.getByRole('button', { name: 'Próximo bloco' }));
        fireEvent.click(screen.getByRole('button', { name: 'Próximo bloco' }));
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Executar' }));
        });
        expect(screen.getByRole('alert')).toHaveTextContent(/Não deu para guardar/);
        expect(screen.getByRole('region', { name: 'Resultado da execução' })).toHaveTextContent('AX = 19');

        f.mockResolvedValueOnce(new Response(JSON.stringify({ tipo: 'tarefa', destino: '/passeio/asm-3' }), { status: 200 }));
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Próxima tarefa' }));
        });
        expect(visitar).toHaveBeenCalledWith('/passeio/asm-3');
    });

    it('o link "Quero tentar eu mesmo" leva à escolha do modo', () => {
        montar();
        expect(screen.getByRole('link', { name: 'Quero tentar eu mesmo' })).toHaveAttribute('href', '/modo');
    });

    it('mostra "tarefa N de 5" e a época na barra de progresso', () => {
        montar();
        expect(screen.getByRole('progressbar', { name: 'Tarefa 2 de 5' })).toHaveAttribute('aria-valuenow', '2');
        expect(screen.getByText('tarefa 2 de 5 · 1985')).toBeInTheDocument();
    });

    it('o glossário fica num painel recolhível', () => {
        const { container } = montar();
        const painel = container.querySelector('details.passeio-glossario') as HTMLDetailsElement;
        expect(painel.open).toBe(false);
        expect(screen.getByText('registrador')).toBeInTheDocument();
    });

    it('o texto do código é mostrado como texto, nunca interpretado', () => {
        const { container } = montar({ passeio: { ...passeio, codigo: 'a\n<img src=x onerror=alert(1)>\nb', blocos: [{ linhas: [1, 3], titulo: 'x', explica: 'y' }, ...passeio.blocos] } });
        expect(container.querySelector('img')).toBeNull();
        expect(container).toHaveTextContent('<img src=x onerror=alert(1)>');
    });
});
