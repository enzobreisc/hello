import { describe, expect, it } from 'vitest';

import { paraSaida } from './ponte';
import type { ResultadoDeExecucao } from './tipos';

const base: ResultadoDeExecucao = { resultados: [{ id: 'c-1-e1-t1', nome: 'x', passou: true, mensagem: null }], falha: null, saida: 'a\nb\n', duracaoMs: 5 };

describe('paraSaida', () => {
    it('vira linhas de saída e sem desafio fora do Difícil', () => {
        const s = paraSaida(base, false);
        expect(s.saida).toEqual(['a', 'b']);
        expect(s.desafio).toEqual([]);
        expect(s.erroDeCodigo).toBeNull();
        expect(s.interrompido).toBe(false);
    });
    it('no Difícil, cada violação vira uma linha reprovada; sem violação, uma aprovada', () => {
        expect(paraSaida({ ...base, violacoes: ['40 linhas'] }, true).desafio).toMatchObject([{ passou: false, descricao: '40 linhas' }]);
        expect(paraSaida(base, true).desafio).toMatchObject([{ passou: true }]);
    });
    it('compilação e tempo', () => {
        expect(paraSaida({ ...base, falha: { tipo: 'compilacao', mensagem: 'Não compilou: x', linha: 3 } }, false).erroDeCodigo).toBe('Não compilou: x');
        expect(paraSaida({ ...base, falha: { tipo: 'tempo', mensagem: 't' } }, false).interrompido).toBe(true);
    });
    it('motor que nem rodou (PHP sem o .wasm) vira "indisponivel", para a tela não enviar a tentativa', () => {
        const s = paraSaida({ ...base, falha: { tipo: 'indisponivel', mensagem: 'O PHP não carregou: x' } }, false);
        expect(s.indisponivel).toBe('O PHP não carregou: x');
        expect(paraSaida(base, false).indisponivel).toBeNull();
    });
});
