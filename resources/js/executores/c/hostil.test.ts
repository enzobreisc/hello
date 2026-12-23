import { describe, expect, it } from 'vitest';

import type { CasoDeTeste } from '../tipos';
import { rodarC } from './corretor';

const arquivos = import.meta.glob('../../../../docs/tarefas.v2.json', { eager: true, import: 'default' }) as Record<string, unknown>;
const v2 = Object.values(arquivos)[0] as Array<{ linguagem: string; tarefas: Array<{ id: string; code: string; etapas: Array<{ testes: CasoDeTeste[] }> }> }>;
const tarefa = (id: string) => v2.flatMap((f) => f.tarefas).find((t) => t.id === id)!;
const casosDe = (id: string) => tarefa(id).etapas.flatMap((e) => e.testes);

/** Roda uma função qualquer do jogador como se fosse o 1º teste de c-3 (devolve a mensagem do 1º teste). */
function msg(codigo: string, id = 'c-4', lim = {}) {
    const r = rodarC(codigo, casosDe(id).slice(0, 1), lim);
    return r.resultados[0].mensagem ?? '';
}

describe('C hostil e erros do jogador', () => {
    it('laço infinito é interrompido pelo tempo', () => {
        const t0 = performance.now();
        const m = msg('struct no{char*nome;struct no*prox;};void limpar(struct no*p){for(;;){}}', 'c-4', { tempoMs: 300 });
        expect(m).toMatch(/Tempo esgotado/);
        expect(performance.now() - t0).toBeLessThan(2000);
    });
    it('recursão infinita vira stack-overflow', () => {
        expect(msg('struct no{char*nome;struct no*prox;};int f(int x){return f(x+1)+1;}void limpar(struct no*p){f(0);}')).toMatch(/stack-overflow/);
    });
    it('malloc gigante devolve NULL sem estourar o navegador', () => {
        expect(msg('struct no{char*nome;struct no*prox;};void limpar(struct no*p){char*x=malloc(4000000000u);if(x==NULL)printf("nulo");}')).toBe('');
    });
    it('ponteiro NULL, uso depois do free, free duplicado, estouro de vetor, divisão por zero', () => {
        const c = (corpo: string) => `struct no{char*nome;struct no*prox;};void limpar(struct no*p){${corpo}}`;
        expect(msg(c('int*q=NULL;*q=1;'))).toMatch(/SEGV on unknown address/);
        expect(msg(c('int*q=malloc(4);free(q);*q=1;'))).toMatch(/heap-use-after-free/);
        expect(msg(c('int*q=malloc(4);free(q);free(q);'))).toMatch(/double-free/);
        expect(msg(c('int*q=malloc(8);q[2]=1;'))).toMatch(/heap-buffer-overflow/);
        expect(msg(c('int v[3];v[3]=1;'))).toMatch(/stack-buffer-overflow/);
        expect(msg(c('int z=0;printf("%d",1/z);'))).toMatch(/Divisão por zero/);
        expect(msg(c('char*s="abc";s[0]=1;'))).toMatch(/só de leitura/);
    });
    it('saída enorme é cortada', () => {
        expect(msg('struct no{char*nome;struct no*prox;};void limpar(struct no*p){int i;for(i=0;i<9000000;i++)printf("xxxxxxxx\\n");}')).toMatch(/imprimiu demais/);
    });
    it('o código inicial de c-4 (com os dois erros) reprova e explica', () => {
        const r = rodarC(tarefa('c-4').code, casosDe('c-4'));
        expect(r.resultados.some((x) => !x.passou)).toBe(true);
        expect(r.resultados.map((x) => x.mensagem).join('|')).toMatch(/heap-use-after-free|blocos vivos/);
    });
    it('p = realloc(p, ...) perde o bloco: o teste de falta de memória pega', () => {
        const r = rodarC(tarefa('c-1').code, casosDe('c-1'));
        expect(r.resultados.find((x) => x.id === 'c-1-e2-t2')?.passou).toBe(false);
    });
    it('erros de compilação trazem a linha e o trecho do compilador', () => {
        const e = (cod: string) => rodarC(cod, casosDe('c-4').slice(0, 1)).falha;
        expect(e('int f(void){int x = 1\nreturn x;}')?.mensagem).toMatch(/linha 1.*expected ';' after/s);
        expect(e('int f(void){return y;}')?.mensagem).toMatch(/use of undeclared identifier/);
        expect(e('typedef struct{int n;}V;int f(V*a){return a.n;}')?.mensagem).toMatch(/did you mean to use '->'/);
        expect(e('int f(int*p){return p;}')?.mensagem).toMatch(/incompatible pointer to integer conversion/);
        expect(e('int f(void){int a=1;a=2;int b=3;return b;}')?.mensagem).toMatch(/mixing declarations and code/);
        expect(e('#include <windows.h>\nint f(void){return 0;}')?.mensagem).toMatch(/não existe neste jogo/);
    });
    it('desafio do Difícil: função proibida e limite de linhas', () => {
        const sol = tarefa('c-1').code;
        const r = rodarC(sol + '\nvoid x(void){memcpy(0,0,0);}', casosDe('c-1'), { restricoes: { funcoes_proibidas: ['memcpy'], max_linhas_codigo: 5 } });
        const ultimo = r.resultados[r.resultados.length - 1];
        expect(ultimo.passou).toBe(false);
        expect(ultimo.mensagem).toMatch(/proíbe usar memcpy.*linhas|linhas.*proíbe usar memcpy/);
    });
});
