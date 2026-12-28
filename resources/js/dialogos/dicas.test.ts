import { describe, expect, it } from 'vitest';

import { DICAS_DO_ROTEIRO, dicasDoRoteiro, dicasDoTexto } from './dicas';

const DICAS = { CX: 'dica de CX', JCXZ: 'dica de JCXZ' };

describe('dicas de jargão', () => {
    it('acha o termo como palavra inteira, em maiúsculas', () => {
        expect(dicasDoTexto('SE CX FOR ZERO, REPETE!!', DICAS)).toEqual(['dica de CX']);
        expect(dicasDoTexto('cx sem maiúscula não conta', DICAS)).toEqual([]);
    });

    it('CX não casa dentro de JCXZ, e cada termo aparece uma vez', () => {
        expect(dicasDoTexto('JCXZ FIM', DICAS)).toEqual(['dica de JCXZ']);
        expect(dicasDoTexto('CX e CX de novo', DICAS)).toEqual(['dica de CX']);
    });

    it('a ordem é a da fala, e não a do glossário', () => {
        expect(dicasDoTexto('JCXZ depois CX', DICAS)).toEqual(['dica de JCXZ', 'dica de CX']);
    });

    it('a abertura tem glossário; outros roteiros não', () => {
        expect(Object.keys(dicasDoRoteiro('abertura'))).toEqual(Object.keys(DICAS_DO_ROTEIRO.abertura));
        expect(dicasDoRoteiro('c-1')).toEqual({});
    });

    it('a dica do CX explica o contador em uma frase simples', () => {
        expect(DICAS_DO_ROTEIRO.abertura.CX).toMatch(/contador/);
        expect(DICAS_DO_ROTEIRO.abertura.JCXZ).toMatch(/zero/);
    });
});
