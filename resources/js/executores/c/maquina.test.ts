import { describe, expect, it } from 'vitest';

import { MaquinaC } from './maquina';

describe('MaquinaC', () => {
    it('soma, laços e printf', () => {
        const m = MaquinaC.compilar('int soma(int n){int i,s=0;for(i=1;i<=n;i++)s+=i;return s;}\nvoid f(void){printf("%d-%s\\n",soma(10),"ok");}');
        expect(m.chamar('soma', 100)).toBe(5050);
        m.chamar('f');
        expect(m.saida()).toBe('55-ok\n');
    });
    it('malloc, struct e ponteiros', () => {
        const m = MaquinaC.compilar('struct no{int v;struct no*p;};int t(void){struct no*a=malloc(sizeof *a);struct no*b=malloc(sizeof *b);int r;a->v=3;a->p=b;b->v=4;b->p=NULL;r=a->p->v+a->v;free(a);free(b);return r;}');
        expect(m.chamar('t')).toBe(7);
        expect(m.rt.vivos).toBe(0);
    });
    it('acusa uso depois do free', () => {
        const m = MaquinaC.compilar('int t(void){int*p=malloc(4);*p=1;free(p);return *p;}');
        expect(() => m.chamar('t')).toThrow(/heap-use-after-free/);
    });
    it('atoi lê só o começo do texto: cem mil números em sequência não ficam quadráticos', () => {
        const m = MaquinaC.compilar(
            'int somar(const char *t){int s=0;const char *p=t;while(*p){s+=atoi(p);while(*p&&*p!=32)p++;while(*p==32)p++;}return s;}\n' +
                'int sinais(void){return atoi("  -42abc")+atoi("+7")+atoi("x9")+atol("12 34");}',
        );
        const texto = Array.from({ length: 100_000 }, (_, i) => i % 1000).join(' ');
        const t0 = performance.now();
        expect(m.chamar('somar', m.rt.guardarTexto([...new TextEncoder().encode(texto)]))).toBe(100 * 499500);
        expect(performance.now() - t0).toBeLessThan(5000);
        expect(m.chamar('sinais')).toBe(-42 + 7 + 0 + 12);
    });
});
