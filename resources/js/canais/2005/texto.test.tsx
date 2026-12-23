import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { blocosDoCorpo, CorpoDaMensagem, semCabecalhoDoPapo, textoPuro } from './texto';

describe('texto das mensagens de 2005', () => {
    it('entende negrito, código e quebra de linha', () => {
        const { container } = render(<CorpoDaMensagem corpo={'Rode **hoje**\no `SELECT` e me avise.'} />);
        expect(container.querySelector('strong')?.textContent).toBe('hoje');
        expect(container.querySelector('code')?.textContent).toBe('SELECT');
        expect(container.querySelectorAll('br')).toHaveLength(1);
    });

    it('trata HTML do corpo como texto, nunca como marcação', () => {
        const ataque = '<script>alert(1)</script> <img src=x onerror="alert(2)">';
        const { container } = render(<CorpoDaMensagem corpo={ataque} />);
        expect(container.querySelector('script')).toBeNull();
        expect(container.querySelector('img')).toBeNull();
        expect(container.textContent).toContain('<script>alert(1)</script>');
    });

    it('junta linhas com ">" numa citação', () => {
        expect(blocosDoCorpo('Oi\n\n> linha 1\n> linha 2\nfim')).toEqual([
            { tipo: 'texto', linhas: ['Oi'] },
            { tipo: 'citacao', linhas: ['linha 1', 'linha 2'] },
            { tipo: 'texto', linhas: ['fim'] },
        ]);
        const { container } = render(<CorpoDaMensagem corpo={'> antes\ndepois'} />);
        expect(container.querySelector('blockquote')?.textContent).toBe('antes');
    });

    it('mostra emoticons de texto com nome para o leitor de tela', () => {
        render(<CorpoDaMensagem corpo={'Valeu :) até amanhã ;-)'} />);
        expect(screen.getByRole('img', { name: 'sorriso' })).toHaveTextContent(':)');
        expect(screen.getByRole('img', { name: 'piscadela' })).toHaveTextContent(';-)');
    });

    it('não confunde dois-pontos de hora ou de código com emoticon', () => {
        render(<CorpoDaMensagem corpo={'Às 10:30 rode `a:(b)` (ok)'} />);
        expect(screen.queryByRole('img')).toBeNull();
    });

    it('resume em texto puro sem a citação', () => {
        expect(textoPuro('**Urgente**: o `estoque`\nficou negativo.\n> mensagem antiga')).toBe(
            'Urgente: o estoque ficou negativo.',
        );
    });

    it('tira o "Fulano diz:" do corpo, que o Papo já escreve no cabeçalho da fala', () => {
        expect(semCabecalhoDoPapo('Gustavo diz:\nvi o e-mail da dona M.')).toBe('vi o e-mail da dona M.');
        expect(semCabecalhoDoPapo('Anselmo diz:\r\nBom dia.')).toBe('Bom dia.');
        // Só a primeira linha, e só quando ela é exatamente o cabeçalho.
        expect(semCabecalhoDoPapo('Ela diz: chega amanhã.')).toBe('Ela diz: chega amanhã.');
        expect(semCabecalhoDoPapo('oi\nGustavo diz:\nnada')).toBe('oi\nGustavo diz:\nnada');
    });
});
