// Só os testes do executor usam Node (ler arquivos, Worker de verdade). O projeto não traz @types/node,
// então estas declarações mínimas bastam para o tsc.
declare module 'node:fs' {
    export function readFileSync(caminho: string, codificacao: string): string;
}
declare module 'node:path' {
    export function resolve(...partes: string[]): string;
}
declare module 'node:http' {
    export type Server = { close(): void; listen(porta: number, host: string, f: () => void): void; address(): unknown };
    export function createServer(f: (req: unknown, res: { end(t: string): void }) => void): Server;
}
declare module 'node:worker_threads' {
    export class Worker {
        constructor(codigo: string, opcoes: Record<string, unknown>);
        postMessage(m: unknown): void;
        terminate(): Promise<number>;
        on(evento: string, f: (...a: any[]) => void): void;
    }
}
declare const __dirname: string;
declare const process: { removeAllListeners(e: string): void; on(e: string, f: () => void): void };
