/// <reference lib="webworker" />
import initSqlJs from 'sql.js';
import sqlWasm from 'sql.js/dist/sql-wasm.wasm?url';

import type { PedidoAoWorker, RespostaDoWorker } from '../executorEmWorker';
import { isolarWorker } from '../isolar';
import { rodarPhp } from './corretor';
import { MotorPhp } from './motor';
import type { PhpLike } from './motor';

/**
 * Worker do PHP. O PHP 8.3 em WebAssembly (php-wasm) não vai no pacote da página: fica em /wasm/php/ (veja
 * public/wasm/LEIA-ME.md para obtê-lo) e é carregado daqui, uma vez por worker. Só depois de tudo carregado a
 * rede é cortada (`isolarWorker`) e o relógio de 2 s começa a contar.
 */
const enviar = (m: RespostaDoWorker) => (self as unknown as { postMessage(m: RespostaDoWorker): void }).postMessage(m);
const PASTA = `${self.location.origin}/wasm/php/`;

/** O php-wasm de navegador foi feito para a página e espia `document` ao iniciar; num Worker, um `document` de mentira basta. */
function documentoDeMentira(): void {
    const g = globalThis as unknown as Record<string, unknown>;
    if (g.document === undefined) {
        g.document = { getElementById: () => null, querySelector: () => null, addEventListener: () => undefined, removeEventListener: () => undefined, body: null, currentScript: null, fullscreenEnabled: false };
    }
    if (g.window === undefined) g.window = self;
}

async function carregar() {
    documentoDeMentira();
    const SQL = await initSqlJs({ locateFile: () => sqlWasm });
    const { PhpWeb } = (await import(/* @vite-ignore */ `${PASTA}PhpWeb.mjs`)) as { PhpWeb: new (args: Record<string, unknown>) => PhpLike & { binary: Promise<unknown> } };
    const fabrica = async () => {
        const php = new PhpWeb({ version: '8.3', ini: 'memory_limit=64M\nmax_execution_time=0\n', locateFile: (arquivo: string) => (arquivo.endsWith('.wasm') ? `${PASTA}${arquivo}` : undefined) });
        await php.binary;
        return php;
    };
    const motor = new MotorPhp(fabrica, 64);
    await motor.preparar();
    motor.aoTerminarRequisicao = () => enviar({ tipo: 'batida' });
    isolarWorker();
    return { SQL, motor };
}

const pronto = carregar();
pronto.then(
    () => enviar({ tipo: 'pronto' }),
    // O arquivo some (o servidor não rodou `npm run wasm:php`) ou o navegador não suporta WebAssembly: frase para o jogador, sem jargão.
    () => enviar({ tipo: 'erro', mensagem: 'O PHP não carregou: o motor de PHP (WebAssembly) não está instalado neste servidor. A fase de PHP não roda agora; nada foi enviado e nenhuma tentativa foi gasta. As outras fases seguem normais.' }),
);

self.onmessage = async (e: MessageEvent<PedidoAoWorker>) => {
    const p = e.data;
    if (p.tipo !== 'rodar') return;
    try {
        const { SQL, motor } = await pronto;
        const resultado = await rodarPhp(p.codigo, p.casos, p.limites, { motor, SQL, aoTerminar: (r) => enviar({ tipo: 'teste', resultado: r }) });
        enviar({ tipo: 'fim', resultado });
    } catch (err) {
        enviar({ tipo: 'erro', mensagem: `Falha inesperada do executor de PHP: ${(err as Error).message}` });
    }
};
