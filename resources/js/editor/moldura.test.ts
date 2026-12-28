import { describe, expect, it } from 'vitest';

import { desemoldurar, emoldurar } from './moldura';

const ORIGINAL = ['A>EDLIN HELLO.ASM', '*L', '       1:*DADOS   SEGMENT', '       2: NUMS    DW   12, 7', '      11: SOMA:   ADD  AX, [SI]', '*E', 'A>_'].join('\n');

describe('moldura do EDLIN', () => {
    it('tira cabeçalho, números e rodapé, e conta o desvio do destaque', () => {
        const { texto, desvio, arquivo } = desemoldurar(ORIGINAL);
        expect(texto).toBe(['DADOS   SEGMENT', 'NUMS    DW   12, 7', 'SOMA:   ADD  AX, [SI]'].join('\n'));
        expect(desvio).toBe(2);
        expect(arquivo).toBe('HELLO.ASM');
    });

    it('emoldura com números sequenciais, que o corretor usa nas mensagens de erro', () => {
        expect(emoldurar('A\nB\nC')).toBe(['A>EDLIN HELLO.ASM', '*L', '       1:*A', '       2: B', '       3: C', '*E', 'A>_'].join('\n'));
    });

    it('volta ao original sem mudar nenhum caractere quando a numeração já é sequencial', () => {
        const original = ['A>EDLIN HELLO.ASM', '*L', '       1:*DADOS   SEGMENT', '       2: NUMS    DW   12, 7', '       3: SOMA:   ADD  AX, [SI]', '*E', 'A>_'].join('\n');
        expect(emoldurar(desemoldurar(original).texto)).toBe(original);
    });

    it('texto cru passa como está', () => {
        expect(desemoldurar('MOV AX, 1')).toEqual({ texto: 'MOV AX, 1', desvio: 0, arquivo: 'HELLO.ASM' });
    });

    it('linhas novas ganham número, e o autoindent não herda prefixo nenhum', () => {
        expect(emoldurar('A\n\nB').split('\n')[3]).toBe('       2: ');
    });
});
