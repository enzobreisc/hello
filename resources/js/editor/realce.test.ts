import { describe, expect, it } from 'vitest';

import { classeDeDiff, tokenizarAsm, tokenizarSql } from './realce';

const classes = (s: string) => tokenizarSql(s).map((t) => `${s.slice(t.de, t.ate)}:${t.classe}`);

describe('realce de SQL', () => {
    it('separa palavra-chave, texto e número', () => {
        expect(classes("WHERE situacao = 'aberto'")).toEqual(['WHERE:palavra', "'aberto':texto"]);
        expect(classes('LIMIT 20;')).toEqual(['LIMIT:palavra', '20:numero']);
    });
    it('função só vale com parêntese, e comentário engole o resto', () => {
        expect(classes('SELECT count(*) -- total')).toEqual(['SELECT:palavra', 'count:funcao', '-- total:comentario']);
        expect(classes('count')).toEqual([]);
    });
    it('aspa dobrada fica dentro do texto', () => {
        expect(classes("'it''s'")).toEqual(["'it''s':texto"]);
    });
});

describe('diff', () => {
    it('reconhece adição e remoção', () => {
        expect(classeDeDiff('+ linha')).toBe('adicao');
        expect(classeDeDiff('- linha')).toBe('remocao');
        expect(classeDeDiff(' contexto')).toBeNull();
    });
});

describe('tokenizarAsm', () => {
    const classes = (linha: string) => tokenizarAsm(linha).map((t) => `${linha.slice(t.de, t.ate)}:${t.classe}`);

    it('separa rótulo, mnemônico, registrador, número e comentário', () => {
        expect(classes('SOMA:   ADD  AX, [SI] ; soma')).toEqual(['SOMA:funcao', 'ADD:palavra', 'AX:tipo', 'SI:tipo', '; soma:comentario']);
        expect(classes('MOV AX, 0FFFFh')).toEqual(['MOV:palavra', 'AX:tipo', '0FFFFh:numero']);
        expect(classes('NUMS DW 12, 7')).toEqual(['DW:preproc', '12:numero', '7:numero']);
    });

    it('CS: de um ASSUME é registrador, não rótulo', () => {
        expect(classes('ASSUME CS:CODIGO')).toEqual(['ASSUME:preproc', 'CS:tipo']);
    });

    it('não confunde nome de variável com instrução e ignora o que está no comentário', () => {
        expect(classes('; MOV AX, 1')).toEqual(['; MOV AX, 1:comentario']);
        expect(classes('FIM: NOP')).toEqual(['FIM:funcao', 'NOP:palavra']);
    });
});
