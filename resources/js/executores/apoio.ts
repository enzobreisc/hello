import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { nativosDoEscopo } from './ambiente';
import { executarCasos } from './nucleo';
import type { EntradaDeExecucao, RestricoesJs, SaidaDeExecucao } from './tipos';

/** Só para os testes (Node): lê tarefas, casos, soluções de referência e soluções comentadas. */
const raiz = resolve(__dirname, '../../..');

export function tarefaJs(id: string): { testes: { id: string; nome: string }[]; code: string } {
    const fases = JSON.parse(readFileSync(resolve(raiz, 'docs/tarefas.v2.json'), 'utf8')) as Array<{ tarefas: Array<{ id: string; code: string; etapas: Array<{ testes: { id: string; nome: string }[] }> }> }>;
    const t = fases.flatMap((f) => f.tarefas).find((x) => x.id === id)!;
    return { testes: t.etapas.flatMap((e) => e.testes), code: t.code };
}

export function casosDe(id: string): string {
    return readFileSync(resolve(raiz, `app/Correcao/Navegador/casos/${id}.js`), 'utf8');
}

export function dificuldadeDe(id: string): { facil: { solucao_comentada: string[] }; dificil: { restricoes: { js: RestricoesJs } } } {
    return JSON.parse(readFileSync(resolve(raiz, `docs/dificuldade/${id}.json`), 'utf8'));
}

/** A "Solução de referência" que fecha cada arquivo docs/testes/js-N.md. */
export function referenciaDe(id: string): string {
    const md = readFileSync(resolve(raiz, `docs/testes/${id}.md`), 'utf8');
    const blocos = [...md.matchAll(/```javascript\n([\s\S]*?)```/g)];
    return blocos[blocos.length - 1][1];
}

export function rodar(id: string, codigo: string, restricoes: RestricoesJs | null = null): Promise<SaidaDeExecucao> {
    const { testes } = tarefaJs(id);
    const entrada: EntradaDeExecucao = { codigo, casos: casosDe(id), testes, restricoes };
    return executarCasos(entrada, nativosDoEscopo(globalThis as unknown as Record<string, unknown>));
}

// O código do jogador pode deixar uma Promise rejeitada sem tratar (no Worker isso é inofensivo); aqui não derruba o Vitest.
process.removeAllListeners('unhandledRejection');
process.on('unhandledRejection', () => {});
