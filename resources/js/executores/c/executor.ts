import { ExecutorEmWorker } from '../executorEmWorker';
import type { WorkerLike } from '../executorEmWorker';
import type { Executor } from '../tipos';

/** Executor de C no navegador: um Web Worker por execução, com `terminate()` no tempo. */
export function criarExecutorC(): Executor {
    return new ExecutorEmWorker(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerLike, 'C');
}
