import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MensagemDeTarefa } from '../../canais/tipos';
import MesaDaEra from './MesaDaEra';
import { mesDaChegada, naoLidasDoRemetente } from './celular';
import type { EstadoDaMesa } from './useMesa';

const de = { id: 'aristides', nome: 'Aristides Bonfim', papel: 'chefe', cor: '#C9B27C' };
const msg = (id: string, extra: Partial<MensagemDeTarefa> = {}): MensagemDeTarefa => ({
    id,
    tarefa: 'asm-1',
    etapa: null,
    tipo: 'conversa',
    canal: 'memorando',
    de,
    corpo: `Corpo de ${id}`,
    hora: 'qua, 16 de janeiro · 08:40',
    ...extra,
});

const m1 = msg('m1', { assunto: 'Admissão' });
const m2 = msg('m2', { assunto: 'Ofício 004' });

function estado(extra: Partial<EstadoDaMesa> = {}): EstadoDaMesa {
    return {
        era: 1985,
        eras: [1985],
        temMesa: true,
        temConversa: true,
        aberta: true,
        visao: { tipo: 'tarefa' },
        eUltimoGrupo: true,
        mensagens: [m1, m2],
        lidas: new Set<string>(),
        respostas: {},
        ativaId: null,
        novaId: null,
        nome: 'Ana',
        naoLidas: 2,
        pedido: null,
        pedidoDaDemanda: null,
        aviso: null,
        chegadaDe: () => null,
        abrir: vi.fn(),
        abrirMesa: vi.fn(),
        fecharMesa: vi.fn(),
        seguir: vi.fn(),
        responder: vi.fn(),
        salvarNome: vi.fn(),
        dispensarAviso: vi.fn(),
        ...extra,
    } as unknown as EstadoDaMesa;
}

/** Finge uma tela de celular: matchMedia responde que a consulta bate. */
function celular(): void {
    vi.stubGlobal(
        'matchMedia',
        vi.fn((consulta: string) => ({ matches: consulta.includes('max-width: 899px'), media: consulta, addEventListener() {}, removeEventListener() {} })),
    );
}

describe('MesaDaEra no celular', () => {
    beforeEach(() => celular());
    afterEach(() => vi.unstubAllGlobals());

    it('mostra a faixa com o mês, a contagem e o nome, e a barra de baixo sempre presente', () => {
        const { container } = render(<MesaDaEra mesa={estado()} />);
        expect(container.querySelector('.mesa-faixa')).toHaveTextContent('Mesa · janeiro de 1985');
        expect(container.querySelector('.mesa-faixa')).toHaveTextContent('2 mensagens novas');
        expect(container.querySelector('.mesa-barra')).toBeInTheDocument();
        expect(container.querySelector('.mesa-controles')).toBeNull();
    });

    it('com uma só mensagem nova, a faixa diz "1 mensagem nova" (singular)', () => {
        const { container } = render(<MesaDaEra mesa={estado({ lidas: new Set(['m1']) })} />);
        expect(container.querySelector('.mesa-faixa')).toHaveTextContent('1 mensagem nova');
        expect(container.querySelector('.mesa-faixa')).not.toHaveTextContent('mensagens novas');
    });

    it('abre na lista e só passa para a leitura quando uma mensagem é aberta', () => {
        const { container, rerender } = render(<MesaDaEra mesa={estado()} />);
        const raiz = screen.getByRole('dialog');
        expect(raiz).toHaveAttribute('data-celular-vista', 'lista');
        expect(container.querySelector('.mesa-topo')).toBeNull();

        rerender(<MesaDaEra mesa={estado({ ativaId: 'm2' })} />);
        expect(raiz).toHaveAttribute('data-celular-vista', 'leitura');
        expect(container.querySelector('.mesa-topo')).toHaveTextContent('Ofício 004');

        fireEvent.click(screen.getByRole('button', { name: /Voltar/ }));
        expect(raiz).toHaveAttribute('data-celular-vista', 'lista');
        expect(container.querySelector('.mesa-topo')).toBeNull();
    });

    it('tocar no papel que já está aberto leva à leitura (depois de um Voltar)', async () => {
        const abrir = vi.fn();
        const { container, rerender } = render(<MesaDaEra mesa={estado({ abrir })} />);
        rerender(<MesaDaEra mesa={estado({ ativaId: 'm2', abrir })} />);
        expect(screen.getByRole('dialog')).toHaveAttribute('data-celular-vista', 'leitura');
        fireEvent.click(screen.getByRole('button', { name: /Voltar/ }));
        expect(screen.getByRole('dialog')).toHaveAttribute('data-celular-vista', 'lista');

        // a pilha mostra a mais nova primeiro: m2 é o primeiro cartão (o canal carrega de forma preguiçosa)
        const folha = await waitFor(() => {
            const achado = container.querySelector<HTMLButtonElement>('.c85-folha button');
            if (!achado) throw new Error('o canal ainda não apareceu');
            return achado;
        });
        fireEvent.click(folha);
        expect(screen.getByRole('dialog')).toHaveAttribute('data-celular-vista', 'leitura');
        expect(abrir).toHaveBeenCalledWith('m2');
    });

    it('a leitura abre sozinha quando a mensagem aberta é a que acabou de chegar', () => {
        render(<MesaDaEra mesa={estado({ ativaId: 'm1', novaId: 'm1' })} />);
        expect(screen.getByRole('dialog')).toHaveAttribute('data-celular-vista', 'leitura');
    });

    it('a barra de baixo leva ao próximo passo da mesa, com o mesmo rótulo de antes', () => {
        const seguir = vi.fn();
        render(<MesaDaEra mesa={estado({ visao: { tipo: 'chegada', i: 0 }, seguir })} />);
        fireEvent.click(screen.getByRole('button', { name: /Ir para a tarefa/ }));
        expect(seguir).toHaveBeenCalledTimes(1);
    });
});

describe('MesaDaEra fora do celular', () => {
    it('sem consulta de tela pequena, a mesa é a de desktop: sem faixa, com os controles de canto', () => {
        const { container } = render(<MesaDaEra mesa={estado()} />);
        expect(container.querySelector('.mesa-faixa')).toBeNull();
        expect(container.querySelector('.mesa-barra')).toBeNull();
        expect(container.querySelector('.mesa-controles')).toBeInTheDocument();
    });
});

describe('ajudantes do celular', () => {
    it('pega o mês e o ano da última mensagem datada', () => {
        expect(mesDaChegada([m1, m2], 1985)).toBe('janeiro de 1985');
        expect(mesDaChegada([msg('x', { hora: '09:00' })], 2005)).toBe('2005');
    });

    it('conta só o que veio de remetente e ainda não foi lido', () => {
        const resposta = msg('r', { de: { id: 'voce', nome: 'Ana' } });
        expect(naoLidasDoRemetente([m1, m2, resposta], new Set(['m1']))).toBe(1);
    });
});
