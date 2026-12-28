import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import CanalGeral from '../../canais/geral/CanalGeral';
import type { MensagemDeTarefa } from '../../canais/tipos';
import type { RespostaDaTentativa } from '../../tipos';
import MesaDaEra from './MesaDaEra';
import { reagrupar, useMesa } from './useMesa';
import type { MesaDoServidor } from './tipos';

const de = { id: 'aristides', nome: 'Aristides', papel: 'chefe', cor: '#C9B27C' };
const msg = (id: string, etapa: 1 | 2 | 3 | null, extra: Partial<MensagemDeTarefa> = {}): MensagemDeTarefa => ({
    id,
    tarefa: 'asm-1',
    etapa,
    tipo: 'conversa',
    canal: 'memorando',
    de,
    corpo: `Corpo de ${id} para {nome}`,
    hora: '09:00',
    ...extra,
});

const demanda = msg('asm-1-demanda', null, { tipo: 'demanda', pedido: 'Some tudo, {nome}.', respostas: [{ id: 'asm-1-demanda-r1', texto: 'Protocolado.', tom: 'seco' }] });
const e1 = msg('asm-1-e1', 1, { pedido: 'Faça a soma.' });
const e2 = msg('asm-1-e2', 2, { pedido: 'Aceite lista vazia.' });

const mesa = (extra: Partial<MesaDoServidor> = {}): MesaDoServidor => ({ nome: 'Ana', tarefas: { 'asm-1': [demanda, e1] }, chegada: null, lidas: [], respostas: {}, ...extra });

const chamadas: string[] = [];
beforeEach(() => {
    chamadas.length = 0;
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string, init: RequestInit) => {
            chamadas.push(`${init.method} ${url}`);
            return { ok: true, json: async () => ({ mensagens: [demanda, msg('reacao', null, { respondeA: 'asm-1-demanda-r1' }), e1], nome: 'Bia' }) };
        }),
    );
});

import { renderHook } from '@testing-library/react';

function montar(m: MesaDoServidor | null, resposta: RespostaDaTentativa | null = null) {
    return renderHook(({ r }) => useMesa(m, 1, 'asm-1', r, null), { initialProps: { r: resposta } });
}

describe('useMesa', () => {
    it('abre a mesa na demanda ainda não lida e marca como lida', () => {
        const { result } = montar(mesa());
        expect(result.current.aberta).toBe(true);
        expect(result.current.ativaId).toBe('asm-1-demanda');
        expect(result.current.era).toBe(1985);
        // O nome entra nos textos.
        expect(result.current.mensagens[0].corpo).toBe('Corpo de asm-1-demanda para Ana');
        expect(result.current.lidas.has('asm-1-demanda')).toBe(true);
        expect(chamadas).toContain('POST /mensagens/lidas');
    });

    it('demanda já lida: a mesa fica fechada e o aviso mostra a mensagem nova', () => {
        const { result } = montar(mesa({ lidas: ['asm-1-demanda'] }));
        expect(result.current.aberta).toBe(false);
        expect(result.current.aviso?.id).toBe('asm-1-e1');
        expect(result.current.naoLidas).toBe(1);
        expect(result.current.pedido?.pedido).toBe('Faça a soma.');
        expect(result.current.pedidoDaDemanda).toBe('Some tudo, Ana.');
    });

    it('sem nome do servidor usa o padrão', () => {
        const { result } = montar(mesa({ nome: null }));
        expect(result.current.nome).toBe('Dev');
    });

    it('a chegada vem antes da tarefa e "seguir" leva à demanda', () => {
        const chegada = [{ id: 'abertura', era: 1985, mensagens: [msg('abertura-m1', null, { tarefa: 'abertura' })] }];
        const { result } = montar(mesa({ chegada }));
        expect(result.current.visao).toEqual({ tipo: 'chegada', i: 0 });
        expect(result.current.ativaId).toBe('abertura-m1');
        act(() => result.current.seguir());
        expect(result.current.visao).toEqual({ tipo: 'tarefa' });
        expect(result.current.ativaId).toBe('asm-1-demanda');
        act(() => result.current.seguir());
        expect(result.current.aberta).toBe(false);
    });

    it('mensagem da etapa seguinte chega com a resposta do envio e vira aviso', () => {
        const { result, rerender } = montar(mesa({ lidas: ['asm-1-demanda', 'asm-1-e1'] }));
        expect(result.current.aviso).toBeNull();
        const resposta = { tarefa: 'asm-1', mensagens: [demanda, e1, e2] } as unknown as RespostaDaTentativa;
        rerender({ r: resposta });
        expect(result.current.aviso?.id).toBe('asm-1-e2');
        expect(result.current.novaId).toBe('asm-1-e2');
        expect(result.current.pedido?.pedido).toBe('Aceite lista vazia.');
        // Abrir a mesa nela lê a mensagem e some o aviso.
        act(() => result.current.abrirMesa('asm-1-e2'));
        expect(result.current.aviso).toBeNull();
        expect(result.current.lidas.has('asm-1-e2')).toBe(true);
    });

    it('responder guarda a escolha e traz a réplica do remetente', async () => {
        const { result } = montar(mesa());
        await act(async () => result.current.responder('asm-1-demanda', 'asm-1-demanda-r1'));
        expect(result.current.respostas).toEqual({ 'asm-1-demanda': 'asm-1-demanda-r1' });
        expect(chamadas).toContain('POST /mensagens/asm-1-demanda/resposta');
        expect(result.current.mensagens.map((m) => m.id)).toEqual(['asm-1-demanda', 'reacao', 'asm-1-e1']);
        // A primeira escolha vale: responder de novo não faz outra chamada.
        const n = chamadas.length;
        await act(async () => result.current.responder('asm-1-demanda', 'outra'));
        expect(chamadas).toHaveLength(n);
    });

    it('trocar o nome limpa, guarda e vale nos textos', async () => {
        const { result } = montar(mesa());
        await act(async () => result.current.salvarNome('  Bia   Souza '));
        expect(result.current.nome).toBe('Bia Souza');
        expect(chamadas).toContain('PATCH /jogador/nome');
        expect(result.current.mensagens[0].corpo).toContain('Bia Souza');
        await act(async () => result.current.salvarNome('   '));
        expect(result.current.nome).toBe('Bia Souza');
    });

    it('reagrupar mantém os grupos e põe o que chegou junto da mensagem anterior', () => {
        const a = msg('a', null);
        const b = msg('b', null);
        const nova = msg('n', null);
        const grupos = [{ id: 'p', era: 1985, mensagens: [a] }, { id: 'p', era: 2005, mensagens: [b] }];
        const r = reagrupar(grupos, [a, nova, b]);
        expect(r.map((g) => g.mensagens.map((m) => m.id))).toEqual([['a', 'n'], ['b']]);
    });
});

describe('MesaDaEra', () => {
    it('mostra o canal da época e o botão para o código', async () => {
        const { result } = montar(mesa());
        render(<MesaDaEra mesa={result.current} />);
        expect(screen.getByRole('dialog', { name: 'Mesa do dev, 1985' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Ir para o código/ })).toBeInTheDocument();
        // O canal desce num pacote próprio: primeiro a mesa mostra só a cor dela, depois o canal.
        expect(await screen.findByText('Pilha da mesa')).toBeInTheDocument();
        // O nome acessível contém o texto visível ("você é Ana").
        fireEvent.click(screen.getByRole('button', { name: /você é Ana.*editar o seu nome/ }));
        expect(screen.getByLabelText('seu nome')).toHaveValue('Ana');
    });
});

describe('pular a mesa', () => {
    it('com a escolha guardada, a mesa não abre sozinha nem solta aviso, e a mensagem segue não lida', () => {
        window.localStorage.setItem('hello:mesa:pular', '1');
        const { result } = montar(mesa());
        expect(result.current.pular).toBe(true);
        expect(result.current.aberta).toBe(false);
        expect(result.current.aviso).toBeNull();
        expect(result.current.naoLidas).toBeGreaterThan(0);
        window.localStorage.removeItem('hello:mesa:pular');
    });

    it('marcar a caixa lembra a escolha, e desmarcar esquece', () => {
        window.localStorage.removeItem('hello:mesa:pular');
        const { result } = montar(mesa());
        act(() => result.current.definirPular(true));
        expect(window.localStorage.getItem('hello:mesa:pular')).toBe('1');
        expect(result.current.pular).toBe(true);
        act(() => result.current.definirPular(false));
        expect(window.localStorage.getItem('hello:mesa:pular')).toBeNull();
    });

    it('a mesa oferece a caixa "ir direto ao código"', () => {
        window.localStorage.removeItem('hello:mesa:pular');
        const { result } = montar(mesa());
        render(<MesaDaEra mesa={result.current} />);
        expect(screen.getByRole('checkbox', { name: /ir direto ao código/ })).not.toBeChecked();
    });
});

describe('MesaDaEra com a tarefa concluída', () => {
    it('o botão leva à próxima tarefa, com o título dela, e não de volta ao código que já passou', () => {
        const { result } = montar(mesa({ lidas: ['asm-1-demanda', 'asm-1-e1'] }));
        const seguir = vi.fn();
        const ir = vi.fn();
        render(<MesaDaEra mesa={{ ...result.current, seguir, aberta: true }} proxima={{ titulo: 'Inverter um texto', ir }} />);
        expect(screen.queryByRole('button', { name: /Ir para o código/ })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: /Próxima tarefa: Inverter um texto/ }));
        expect(seguir).toHaveBeenCalledTimes(1);
        expect(ir).toHaveBeenCalledTimes(1);
    });
});

describe('canal geral', () => {
    it('lê as mensagens, mostra a resposta escolhida e trata o texto como texto', () => {
        const hostil = msg('h', null, { corpo: '<img src=x onerror=alert(1)> **negrito**', respostas: [{ id: 'h-r1', texto: 'Ok.', tom: 'seco' }] });
        const { container } = render(
            <CanalGeral era={2005} mensagens={[hostil]} ativaId="h" lidas={new Set()} nomeDoJogador="Ana" reduzirMovimento respostas={{ h: 'h-r1' }} onAbrir={() => {}} onResponder={() => {}} />,
        );
        expect(container.querySelector('img')).toBeNull();
        expect(screen.getByText('negrito').tagName).toBe('STRONG');
        expect(screen.getByText(/Você respondeu/)).toBeInTheDocument();
    });

    it('saindo: não aceita "Seguir" nem Esc de novo (a saída não chama seguir duas vezes)', () => {
        const { result } = montar(mesa());
        const seguir = vi.fn();
        render(<MesaDaEra mesa={{ ...result.current, seguir }} saindo />);
        const dialogo = screen.getByRole('dialog', { hidden: true });
        expect(dialogo).toHaveClass('mesa-saindo');
        fireEvent.click(screen.getByRole('button', { name: /Ir para o código/, hidden: true }));
        fireEvent.keyDown(dialogo, { key: 'Escape' });
        expect(seguir).not.toHaveBeenCalled();
    });
});
