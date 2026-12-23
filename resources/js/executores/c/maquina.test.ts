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
});
