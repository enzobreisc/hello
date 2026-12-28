import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Traco from './Traco';
import type { Traco as T } from './reprodutor';

function traco(extra: Partial<T> = {}): T {
    return {
        versao: 1,
        status: 'concluido',
        encerramento: 'fim_do_codigo',
        mensagem: null,
        erro: null,
        limites: { instrucoes: 10000, memoria: 65536 },
        instrucoes: [
            { ip: 0, linha: 7, texto: 'MOV AX, 5' },
            { ip: 1, linha: 8, texto: 'MOV DL, 65' },
        ],
        simbolos: { dados: { NUMS: { endereco: 0, tam: 2, bytes: 4 } }, rotulos: {} },
        inicial: { registradores: { AX: 0, DX: 0 }, flags: { CF: 0 }, memoria: { inicio: 0, bytes: [1, 0, 2, 0] }, saida: '' },
        passos: [
            { n: 1, ip: 0, linha: 7, registradores: { AX: [0, 5] } },
            { n: 2, ip: 1, linha: 8, registradores: { DX: [0, 65] }, saida: 'A' },
        ],
        final: { registradores: { AX: 5 }, flags: {}, saida: 'A', instrucoes: 2, profundidade_da_pilha: 0 },
        ...extra,
    };
}

const reg = (nome: string) => within(screen.getByRole('region', { name: 'Registradores' })).getByText(nome).nextElementSibling?.firstChild?.textContent;
const decimal = (nome: string) => within(screen.getByRole('region', { name: 'Registradores' })).getByText(nome).nextElementSibling?.querySelector('.dec')?.textContent;

describe('Traço no navegador', () => {
    it('avança e volta sem falar com o servidor', () => {
        const fetchEspiao = vi.spyOn(globalThis, 'fetch');
        render(<Traco traco={traco()} />);
        expect(screen.getByText(/passo 0 de 2/)).toBeInTheDocument();
        expect(screen.getByText(/Próxima instrução, linha 7: MOV AX, 5/)).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Avançar um passo' }));
        expect(reg('AX')).toBe('0005');
        expect(decimal('AX')).toBe('5');
        fireEvent.click(screen.getByRole('button', { name: 'Avançar um passo' }));
        expect(reg('DX')).toBe('0041');
        expect(screen.getByText('Fim da execução.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Avançar um passo' })).toBeDisabled();
        expect(screen.getByText('A', { selector: 'pre' })).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Voltar um passo' }));
        expect(reg('DX')).toBe('0000');
        fireEvent.click(screen.getByRole('button', { name: 'Voltar ao início' }));
        expect(reg('AX')).toBe('0000');
        expect(screen.getByText('(nada impresso ainda)')).toBeInTheDocument();
        expect(fetchEspiao).not.toHaveBeenCalled();
    });

    it('as setas do teclado andam pelo programa', () => {
        render(<Traco traco={traco()} />);
        const regiao = screen.getByRole('region', { name: 'Passo a passo do programa' });
        fireEvent.keyDown(regiao, { key: 'ArrowRight' });
        expect(reg('AX')).toBe('0005');
        fireEvent.keyDown(regiao, { key: 'End' });
        expect(screen.getByText(/passo 2 de 2/)).toBeInTheDocument();
        fireEvent.keyDown(regiao, { key: 'ArrowLeft' });
        expect(screen.getByText(/passo 1 de 2/)).toBeInTheDocument();
    });

    it('marca a instrução que vem agora e mostra o aviso quando o programa para por erro', () => {
        render(<Traco traco={traco({ status: 'erro', mensagem: 'Divisão por zero.', erro: { linha: 8, mensagem: 'Divisão por zero.' } })} />);
        const lista = screen.getByRole('region', { name: 'Programa' });
        expect(within(lista).getByText('MOV AX, 5').closest('li')).toHaveAttribute('aria-current', 'step');
        fireEvent.keyDown(screen.getByRole('region', { name: 'Passo a passo do programa' }), { key: 'End' });
        expect(screen.getByRole('alert')).toHaveTextContent('Divisão por zero.');
    });

    it('erro de montagem mostra a mensagem em vez dos controles', () => {
        render(<Traco traco={traco({ status: 'erro_de_montagem', mensagem: 'Linha 12: instrução desconhecida.', passos: [], inicial: null, final: null, erro: { linha: 12, mensagem: 'x' } })} />);
        expect(screen.getByRole('alert')).toHaveTextContent('Linha 12');
        expect(screen.queryByRole('button', { name: 'Avançar um passo' })).not.toBeInTheDocument();
    });
});

describe('Traço: ajudas para quem está começando', () => {
    it('explica as flags numa legenda e nomeia os botões que só tinham ícone', () => {
        render(<Traco traco={traco()} />);
        expect(screen.getByText(/CF = vai-um/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Avançar um passo' })).toHaveAttribute('title', expect.stringContaining('Avançar'));
        expect(screen.getByRole('button', { name: 'Voltar um passo' })).toHaveTextContent('Voltar');
    });
});
