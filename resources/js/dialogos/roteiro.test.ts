import { describe, expect, it } from 'vitest';

import {
    corLegivelSobre,
    destinoDe,
    efeitosDoNo,
    estadoInicial,
    historicoDeFalas,
    mapaDeNos,
    reducerDoDialogo,
    retomar,
} from './roteiro';
import { roteiroDeExemplo } from './testes/roteiro-exemplo';

describe('roteiro', () => {
    const roteiro = roteiroDeExemplo();
    const nos = mapaDeNos(roteiro);

    it('normaliza o efeito (objeto ou lista) para uma lista', () => {
        expect(efeitosDoNo(nos.get('s2')!)).toHaveLength(2);
        expect(efeitosDoNo(nos.get('rb')!)).toEqual([{ tipo: 'pausa', valor: 'meio segundo' }]);
        expect(efeitosDoNo(nos.get('s1')!)).toEqual([]);
    });

    it('nó de escolha só anda escolhendo, e a escolha leva à réplica própria', () => {
        const reducer = reducerDoDialogo(nos);
        let estado = { ...estadoInicial(roteiro), atual: 'esc' };

        expect(reducer(estado, { tipo: 'avancar' })).toBe(estado);
        expect(reducer(estado, { tipo: 'escolher', indice: 5 })).toBe(estado);

        estado = reducer(estado, { tipo: 'escolher', indice: 1 });
        expect(estado.atual).toBe('rb');
        expect(estado.escolhas).toEqual([{ no: 'esc', indice: 1 }]);
        expect(destinoDe(nos.get('rb')!)).toBe('c1');
    });

    it('termina no nó final e depois não anda mais', () => {
        const reducer = reducerDoDialogo(nos);
        let estado = { ...estadoInicial(roteiro), atual: 'fim' };
        estado = reducer(estado, { tipo: 'avancar' });
        expect(estado.terminou).toBe(true);
        expect(reducer(estado, { tipo: 'avancar' })).toBe(estado);
    });

    it('retoma refazendo o caminho pelas escolhas salvas', () => {
        const retomado = retomar(roteiro, 'c1', [{ no: 'esc', indice: 0 }]);

        expect(retomado?.atual).toBe('c1');
        expect(retomado?.historico).toEqual(['s1', 's2', 'esc', 'ra']);
        expect(retomado?.escolhas).toEqual([{ no: 'esc', indice: 0 }]);
    });

    it('não retoma de um salvo que não casa com o roteiro', () => {
        expect(retomar(roteiro, 'c1', [])).toBeNull(); // passou pela escolha sem ter escolhido
        expect(retomar(roteiro, 'c1', [{ no: 'esc', indice: 9 }])).toBeNull();
        expect(retomar(roteiro, 'no_que_sumiu', [])).toBeNull();
    });

    it('monta o histórico com a resposta do jogador', () => {
        const estado = retomar(roteiro, 'c1', [{ no: 'esc', indice: 1 }])!;
        const linhas = historicoDeFalas(roteiro, nos, estado);

        expect(linhas.map((l) => l.texto)).toContain('Que eu sobrevivi ao LOOP.');
        expect(linhas.find((l) => l.voce)?.nome).toBe('Você');
        expect(linhas[0].nome).toBeNull(); // narração
    });

    it('escolhe texto escuro ou claro conforme a cor do falante', () => {
        expect(corLegivelSobre('#C9C6BC')).toBe('#101218');
        expect(corLegivelSobre('#FFB23E')).toBe('#101218');
        expect(corLegivelSobre('#1F4B73')).toBe('#FFFFFF');
        expect(corLegivelSobre('não é cor')).toBe('#101218');
    });
});
