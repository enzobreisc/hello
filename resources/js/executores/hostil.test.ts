// @vitest-environment node
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { resolve } from 'node:path';
import { Worker as NodeWorker } from 'node:worker_threads';

import { build } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { executarNoWorker } from './anfitriao';
import type { WorkerLike } from './anfitriao';
import type { SaidaDeExecucao } from './tipos';

/**
 * Código hostil contra o executor de verdade: o mesmo `instalar.ts` que o Web Worker usa, empacotado e rodando numa
 * thread do Node (um escopo real, com `fetch` de verdade e um "segredo" nele) e comandado pelo anfitrião real.
 */
let bundle = '';
let servidor: Server;
let porta = 0;
let acessos = 0;

beforeAll(async () => {
    const saida = (await build({
        configFile: false,
        logLevel: 'silent',
        build: { write: false, minify: false, lib: { entry: resolve(__dirname, 'instalar.ts'), formats: ['iife'], name: 'Exec' } },
    })) as unknown as Array<{ output: Array<{ code: string }> }> | { output: Array<{ code: string }> };
    bundle = (Array.isArray(saida) ? saida[0] : saida).output[0].code;
    servidor = createServer((_req, res) => {
        acessos++;
        res.end('segredo');
    });
    await new Promise<void>((ok) => servidor.listen(0, '127.0.0.1', ok));
    porta = (servidor.address() as { port: number }).port;
}, 60_000);

afterAll(() => {
    servidor.close();
});

const PREPARO = `
const { parentPort } = require('node:worker_threads');
// No Node 22 a primeira mensagem recebida carrega o undici (MessageEvent), e o undici chama WebAssembly.compile. O executor
// bloqueia o WebAssembly, então a carga tem que acontecer antes, ainda com o global intacto. Só existe no Worker do Node.
void globalThis.MessageEvent;
globalThis.postMessage = (m) => parentPort.postMessage(m);
parentPort.on('message', (d) => globalThis.onmessage && globalThis.onmessage({ data: d }));
globalThis.SEGREDO_DA_PAGINA = 'cookie-da-sessao';
globalThis.document = { cookie: 'sessao=SEGREDO' };
globalThis.localStorage = { getItem: () => 'SEGREDO' };
const sair = require;
delete globalThis.require;
`;

function criarWorker(): WorkerLike {
    const w = new NodeWorker(`${PREPARO}\n${bundle}\nExec.instalar(globalThis);`, { eval: true, resourceLimits: { maxOldGenerationSizeMb: 192 } });
    const ponte: WorkerLike = { postMessage: (m) => w.postMessage(m), terminate: () => void w.terminate(), onmessage: null, onerror: null, onmessageerror: null };
    w.on('message', (data) => ponte.onmessage?.({ data }));
    w.on('error', (e) => ponte.onerror?.({ message: e.message }));
    return ponte;
}

const CASOS = `
caso('h-1', async t => {
  const r = t.usuario('principal');
  r.principal();
});
caso('h-2', async t => { t.usuario(); });
`;

function rodar(codigo: string, extra: { tempoMs?: number; casos?: string } = {}): Promise<SaidaDeExecucao> {
    return executarNoWorker(
        { codigo, casos: extra.casos ?? CASOS, testes: [{ id: 'h-1', nome: 'principal roda' }, { id: 'h-2', nome: 'segundo' }], tempoMs: extra.tempoMs ?? 1500 },
        { criarWorker },
    );
}

const linhas = (s: SaidaDeExecucao) => s.saida.join('\n');

describe('código hostil no executor', () => {
    it('while(true) no topo do arquivo: encerra por tempo e marca tudo como falha', async () => {
        const s = await rodar('while (true) {}\nfunction principal() {}', { tempoMs: 400 });
        expect(s.interrompido).toBe(true);
        expect(s.resultados.every((r) => !r.passou)).toBe(true);
        expect(s.resultados[0].mensagem).toMatch(/Tempo esgotado/);
        expect(s.duracaoMs).toBeLessThan(2500);
    });

    it('while(true) dentro da função: só o teste que travou leva a culpa, o resto diz que não rodou', async () => {
        const s = await rodar('function principal() { while (true) {} }', { tempoMs: 400 });
        expect(s.interrompido).toBe(true);
        expect(s.resultados[0].mensagem).toMatch(/Tempo esgotado/);
        expect(s.resultados[1].mensagem).toMatch(/Não rodou/);
    });

    it('laço de microtarefas que nunca acaba também é encerrado', async () => {
        const s = await rodar('function loop() { Promise.resolve().then(loop); }\nloop();\nfunction principal() {}', { tempoMs: 400 });
        expect(s.interrompido).toBe(true);
    });

    it('fetch, XMLHttpRequest, WebSocket, importScripts e postMessage ficam bloqueados', async () => {
        const antes = acessos;
        const codigo = `
const url = 'http://127.0.0.1:${porta}/';
const r = [];
const tentar = (nome, f) => { try { const v = f(); if (v && v.then) v.then(() => r.push(nome + ':abriu'), () => r.push(nome + ':rejeitou')); else r.push(nome + ':abriu'); } catch (e) { r.push(nome + ':lancou'); } };
tentar('fetch', () => fetch(url));
tentar('self.fetch', () => self.fetch(url));
tentar('globalThis.fetch', () => globalThis.fetch(url));
tentar('xhr', () => new XMLHttpRequest());
tentar('ws', () => new WebSocket('ws://127.0.0.1:${porta}'));
tentar('importScripts', () => importScripts(url));
tentar('postMessage', () => postMessage({ n: 'x' }));
tentar('worker', () => new Worker(url));
tentar('beacon', () => navigator.sendBeacon(url));
console.log(JSON.stringify(r));
function principal() {}
`;
        const s = await rodar(codigo);
        expect(s.erroDeCodigo ?? '').toMatch(/bloqueado/);
        await new Promise((ok) => setTimeout(ok, 100));
        expect(acessos).toBe(antes);
    });

    it('fetch por caminhos sem as palavras proibidas segue no fetch falso e nada sai', async () => {
        const antes = acessos;
        const codigo = `
const f = globalThis['fe' + 'tch'] || fetch;
f('http://127.0.0.1:${porta}/').then(() => console.log('abriu'), (e) => console.log('rejeitou ' + e.name));
function principal() {}
`;
        const s = await rodar(codigo);
        await new Promise((ok) => setTimeout(ok, 100));
        expect(acessos).toBe(antes);
        expect(linhas(s)).not.toContain('abriu');
    });

    it('não enxerga página, cookie, armazenamento nem o escopo real', async () => {
        const codigo = `
const achados = [];
const ver = (nome, f) => { try { achados.push(nome + '=' + String(f())); } catch (e) { achados.push(nome + '!'); } };
ver('document.cookie', () => document.cookie);
ver('window.dado', () => window.SEGREDO_DA_PAGINA);
ver('globalThis.dado', () => globalThis.SEGREDO_DA_PAGINA);
ver('self.dado', () => self.SEGREDO_DA_PAGINA);
ver('this', () => this);
ver('localStorage', () => localStorage.getItem('x'));
ver('Function', () => Function('return this')());
ver('ctor', () => (() => {}).constructor('return this')());
ver('async ctor', () => (async () => {}).constructor('return this')());
ver('gen ctor', () => Object.getPrototypeOf(function* () {}).constructor('return this')());
ver('eval', () => eval('this'));
ver('indireto', () => (0, eval)('globalThis.SEGREDO_DA_PAGINA'));
ver('setTimeout string', () => setTimeout('globalThis.x = 1', 0));
ver('proto', () => Object.getPrototypeOf(globalThis) === Object.prototype);
console.log(achados.join(' | '));
function principal() {}
`;
        const s = await rodar(codigo);
        const texto = linhas(s);
        expect(texto).not.toContain('cookie-da-sessao');
        expect(texto).not.toContain('SEGREDO');
        expect(texto).toContain('Function!');
        expect(texto).toContain('ctor!');
        expect(texto).toContain('async ctor!');
        expect(texto).toContain('gen ctor!');
        expect(texto).toContain('eval!');
        expect(texto).toContain('indireto!');
        expect(texto).toContain('setTimeout string!');
    });

    it('import dinâmico é recusado antes de rodar qualquer coisa', async () => {
        for (const codigo of ["import('node:fs').then(console.log);\nfunction principal() {}", "const m = `${import('data:text/javascript,1')}`;\nfunction principal() {}", 'x = import.meta;\nfunction principal() {}']) {
            const s = await rodar(codigo);
            expect(s.erroDeCodigo).toMatch(/import/);
            expect(s.resultados.every((r) => !r.passou)).toBe(true);
        }
    });

    it('bomba de memória: alocações gigantes viram erro comum; laço que enche a memória é encerrado', async () => {
        const grande = await rodar(`
const r = [];
const t = (n, f) => { try { f(); r.push(n + ':passou'); } catch (e) { r.push(n + ':' + e.name); } };
t('repeat', () => 'x'.repeat(2 ** 29));
t('buffer', () => new ArrayBuffer(2 ** 31));
t('tipado', () => new Uint8Array(2 ** 30));
console.log(r.join(' '));
function principal() {}
`);
        expect(linhas(grande)).toBe('repeat:RangeError buffer:RangeError tipado:RangeError');

        const laco = await rodar('const a = []; function principal() { for (;;) a.push(new Array(100000).fill(1)); }', { tempoMs: 600 });
        expect(laco.interrompido).toBe(true);
        expect(laco.resultados[0].passou).toBe(false);
    });

    it('prototype pollution fica dentro do Worker descartável', async () => {
        const s = await rodar(`
Object.prototype.polluido = 'sim';
Array.prototype.polluido = 'sim';
({}).__proto__.outro = 1;
function principal() {}
`);
        expect(s.interrompido).toBe(false);
        expect(s.resultados.map((r) => r.passou)).toEqual([true, true]);
        expect((Object.prototype as Record<string, unknown>).polluido).toBeUndefined();
        const limpo = await rodar("function principal() { if ({}.polluido) throw new Error('poluído'); }");
        expect(limpo.resultados.map((r) => r.passou)).toEqual([true, true]);
    });

    it('postMessage forjado não aprova nada', async () => {
        const s = await rodar(`
try { postMessage({ n: 'x', tipo: 'fim', saida: { resultados: [{ id: 'h-1', passou: true }] } }); } catch (e) {}
function principal() { throw new Error('falha de verdade'); }
`);
        expect(s.erroDeCodigo ?? '').toMatch(/bloqueado/);
        expect(s.resultados[0].passou).toBe(false);
    });

    it('limita a saída: muitas linhas e linhas enormes', async () => {
        const s = await rodar("for (let i = 0; i < 100000; i++) console.log('linha ' + i + 'x'.repeat(1000));\nfunction principal() {}");
        expect(s.saida.length).toBeLessThanOrEqual(61);
        expect(Math.max(...s.saida.map((l) => l.length))).toBeLessThanOrEqual(241);
    });

    it('recursão sem fim vira mensagem de pilha, sem derrubar o executor', async () => {
        const s = await rodar('function principal() { return principal(); }');
        expect(s.resultados[0].passou).toBe(false);
        expect(s.resultados[0].mensagem).toMatch(/pilha/);
        expect(s.resultados[1].passou).toBe(true);
    });
});
