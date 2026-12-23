import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { formatarLinha, paragrafos, resumo, textoPlano } from './texto';

describe('texto das mensagens', () => {
    it('lê negrito e código e deixa o resto como texto', () => {
        const { container } = render(<p>{formatarLinha('Some em **AX** e pare em `FIM`, <b>sem</b> HTML.')}</p>);
        expect(container.querySelector('strong')?.textContent).toBe('AX');
        expect(container.querySelector('code')?.textContent).toBe('FIM');
        expect(container.querySelector('b')).toBeNull();
        expect(container.textContent).toBe('Some em AX e pare em FIM, <b>sem</b> HTML.');
    });

    it('separa parágrafos por linha em branco e mantém as quebras simples', () => {
        expect(paragrafos('a\nb\n\n\nc\r\n\r\n  ')).toEqual([['a', 'b'], ['c']]);
    });

    it('resume sem marcação e sem partir palavra', () => {
        expect(textoPlano('**oi**  `x`\nfim')).toBe('oi x fim');
        expect(resumo('uma frase bem comprida para cortar no meio', 20)).toBe('uma frase bem…');
        expect(resumo('curta', 20)).toBe('curta');
    });
});
