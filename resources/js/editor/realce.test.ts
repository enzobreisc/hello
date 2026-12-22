import { describe, expect, it } from 'vitest';

import { classeDeDiff, tokenizarSql } from './realce';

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
