import { describe, expect, it } from 'vitest';

import { ehTraco, hex, Reprodutor } from './reprodutor';
import type { Traco } from './reprodutor';

function traco(): Traco {
    return {
        versao: 1,
        status: 'concluido',
        encerramento: 'fim_do_codigo',
        mensagem: null,
        erro: null,
        limites: { instrucoes: 10000, memoria: 65536 },
        instrucoes: [
            { ip: 0, linha: 1, texto: 'MOV AX, 5' },
            { ip: 1, linha: 2, texto: 'PUSH AX' },
            { ip: 2, linha: 3, texto: 'MOV [SI], AX' },
            { ip: 3, linha: 4, texto: 'POP BX' },
            { ip: 4, linha: 5, texto: 'MOV DL, 65' },
        ],
        simbolos: { dados: { V: { endereco: 0, tam: 2, bytes: 4 } }, rotulos: {} },
        inicial: {
            registradores: { AX: 0, BX: 0, SP: 0, SI: 0 },
            flags: { ZF: 0 },
            memoria: { inicio: 0, bytes: [1, 2, 3, 4] },
            saida: '',
        },
        passos: [
            { n: 1, ip: 0, linha: 1, registradores: { AX: [0, 5] } },
            { n: 2, ip: 1, linha: 2, registradores: { SP: [0, 65534] }, pilha: [{ op: 'empilhar', endereco: 65534, antes: 0, valor: 5 }] },
            {
                n: 3,
                ip: 2,
                linha: 3,
                memoria: [
                    { endereco: 0, antes: 1, depois: 5 },
                    { endereco: 1, antes: 2, depois: 0 },
                ],
                flags: { ZF: [0, 1] },
            },
            { n: 4, ip: 3, linha: 4, registradores: { BX: [0, 5], SP: [65534, 0] }, pilha: [{ op: 'desempilhar', endereco: 65534, valor: 5 }] },
            { n: 5, ip: 4, linha: 5, registradores: { DX: [0, 65] }, saida: 'A' },
        ],
        final: { registradores: { AX: 5 }, flags: {}, saida: 'A', instrucoes: 5, profundidade_da_pilha: 2 },
    };
}

describe('Reprodutor do traço', () => {
    it('avançar até o fim chega ao estado final e voltar até o começo, ao inicial', () => {
        const r = new Reprodutor(traco());
        r.irPara(99);
        expect(r.passo).toBe(5);
        expect(r.registradores).toMatchObject({ AX: 5, BX: 5, SP: 0, DX: 65 });
        expect(r.flags.ZF).toBe(1);
        expect([...r.memoria.slice(0, 4)]).toEqual([5, 0, 3, 4]);
        expect(r.saida).toBe('A');
        expect(r.pilha).toEqual([]);

        r.irPara(0);
        expect(r.registradores).toMatchObject({ AX: 0, BX: 0, SP: 0 });
        expect(r.flags.ZF).toBe(0);
        expect([...r.memoria.slice(0, 4)]).toEqual([1, 2, 3, 4]);
        expect(r.saida).toBe('');
    });

    it('a pilha sobe no PUSH e volta ao desfazer o POP', () => {
        const r = new Reprodutor(traco());
        r.irPara(2);
        expect(r.pilha).toEqual([{ endereco: 65534, valor: 5 }]);
        r.irPara(4);
        expect(r.pilha).toEqual([]);
        r.voltar();
        expect(r.pilha).toEqual([{ endereco: 65534, valor: 5 }]);
    });

    it('ir direto a um passo dá o mesmo estado que avançar um a um', () => {
        const a = new Reprodutor(traco());
        const b = new Reprodutor(traco());
        for (let i = 0; i < 3; i++) a.avancar();
        b.irPara(3);
        expect(b.registradores).toEqual(a.registradores);
        expect(b.memoria).toEqual(a.memoria);
    });

    it('não passa dos limites e diz qual passo veio e qual vem', () => {
        const r = new Reprodutor(traco());
        expect(r.voltar()).toBe(false);
        expect(r.atual).toBeNull();
        expect(r.proxima?.linha).toBe(1);
        r.irPara(5);
        expect(r.avancar()).toBe(false);
        expect(r.proxima).toBeNull();
        expect(r.atual?.linha).toBe(5);
    });

    it('apontar para os registradores e bytes que o passo mudou', () => {
        const r = new Reprodutor(traco());
        r.irPara(3);
        const m = r.mudancas();
        expect([...m.memoria]).toEqual([0, 1]);
        expect([...m.flags]).toEqual(['ZF']);
    });

    it('traço de erro de montagem não tem passos nem estado inicial', () => {
        const erro = { ...traco(), status: 'erro_de_montagem' as const, passos: [], inicial: null, final: null };
        const r = new Reprodutor(erro);
        expect(r.total).toBe(0);
        expect(r.avancar()).toBe(false);
    });
});

describe('ehTraco e hex', () => {
    it('reconhece um traço e recusa o resto', () => {
        expect(ehTraco(traco())).toBe(true);
        expect(ehTraco(null)).toBe(false);
        expect(ehTraco({ status: 'concluido' })).toBe(false);
    });
    it('formata hexadecimal em maiúsculas com zeros à esquerda', () => {
        expect(hex(255)).toBe('00FF');
        expect(hex(10, 2)).toBe('0A');
    });
});
