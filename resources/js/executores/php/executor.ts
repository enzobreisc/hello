import { ExecutorEmWorker } from '../executorEmWorker';
import type { WorkerLike } from '../executorEmWorker';
import type { Executor } from '../tipos';

/** Executor de PHP no navegador: PHP 8.3 em WebAssembly num Web Worker, com `terminate()` no tempo. */
export function criarExecutorPhp(): Executor {
    return new ExecutorEmWorker(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerLike, 'PHP');
}
