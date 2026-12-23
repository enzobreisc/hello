import type { CasoDeTeste, Executor, LimitesDeExecucao, ResultadoDeExecucao, ResultadoDoTeste } from './tipos';
import { LIMITES_PADRAO, reprovarTodos } from './tipos';

/** O que o main manda e recebe do worker. Igual para C e PHP. */
export type PedidoAoWorker = { tipo: 'rodar'; codigo: string; casos: CasoDeTeste[]; limites: LimitesDeExecucao };
export type RespostaDoWorker =
    | { tipo: 'pronto' }
    | { tipo: 'teste'; resultado: ResultadoDoTeste }
    /** Uma requisição do teste terminou (PHP): o teste está andando, e não preso. Recomeça o relógio. */
    | { tipo: 'batida' }
    | { tipo: 'fim'; resultado: ResultadoDeExecucao }
    | { tipo: 'erro'; mensagem: string };

/** O mínimo que o executor usa de um Worker (facilita testar sem navegador). */
export interface WorkerLike {
    postMessage(m: PedidoAoWorker): void;
    terminate(): void;
    onmessage: ((e: { data: RespostaDoWorker }) => void) | null;
    onerror: ((e: { message?: string }) => void) | null;
}

/**
 * Executor que roda cada execução num Web Worker novo. O relógio de `tempoMs` recomeça a cada teste que termina (e, no PHP, a cada requisição que termina: um teste do portal faz 14 requisições e leva mais de 2 s no total, sem estar preso);
 * se um teste passar disso o worker é encerrado com `terminate()` (nada o interrompe por dentro) e os testes que
 * faltavam reprovam com a explicação do tempo.
 */
export class ExecutorEmWorker implements Executor {
    private worker: WorkerLike | null = null;
    private cancelar: (() => void) | null = null;

    constructor(
        private readonly criar: () => WorkerLike,
        private readonly rotulo: string,
        /** Segundos extras para o worker carregar o binário na primeira vez (o relógio só conta depois do `pronto`). */
        private readonly tempoDeCarga = 60000,
    ) {}

    rodar(codigo: string, casos: CasoDeTeste[], limites: Partial<LimitesDeExecucao> = {}): Promise<ResultadoDeExecucao> {
        this.encerrar();
        const lim: LimitesDeExecucao = { ...LIMITES_PADRAO, ...limites };
        const inicio = performance.now();
        return new Promise((resolver) => {
            let w: WorkerLike;
            try {
                w = this.criar();
            } catch (e) {
                resolver(reprovarTodos(casos, { tipo: 'indisponivel', mensagem: `O executor de ${this.rotulo} não carregou neste navegador: ${(e as Error).message}` }));
                return;
            }
            this.worker = w;
            const feitos: ResultadoDoTeste[] = [];
            let relogio: ReturnType<typeof setTimeout> | null = null;
            let acabou = false;
            const terminar = (r: ResultadoDeExecucao) => {
                if (acabou) return;
                acabou = true;
                if (relogio) clearTimeout(relogio);
                w.terminate();
                if (this.worker === w) this.worker = null;
                this.cancelar = null;
                resolver(r);
            };
            const armar = (ms: number, aoEstourar: () => void) => {
                if (relogio) clearTimeout(relogio);
                relogio = setTimeout(aoEstourar, ms);
            };
            const estourouOTempo = () => {
                const mensagem = `Tempo esgotado: o programa passou de ${Math.round(lim.tempoMs / 1000)} s e foi interrompido (talvez um laço que não termina).`;
                const resultados = casos.map((c, i) => feitos[i] ?? { id: c.id, nome: c.nome, passou: false, mensagem: i === feitos.length ? mensagem : 'Não rodou: o teste anterior passou do tempo.' });
                terminar({ resultados, falha: { tipo: 'tempo', mensagem }, saida: '', duracaoMs: performance.now() - inicio });
            };
            this.cancelar = () =>
                terminar(reprovarTodos(casos, { tipo: 'indisponivel', mensagem: 'A execução foi cancelada.' }, '', performance.now() - inicio));
            armar(this.tempoDeCarga, () => terminar(reprovarTodos(casos, { tipo: 'indisponivel', mensagem: `O executor de ${this.rotulo} demorou demais para carregar.` })));
            w.onmessage = (e) => {
                const m = e.data;
                if (m.tipo === 'pronto') armar(lim.tempoMs, estourouOTempo);
                else if (m.tipo === 'teste') {
                    feitos.push(m.resultado);
                    armar(lim.tempoMs, estourouOTempo);
                } else if (m.tipo === 'batida') armar(lim.tempoMs, estourouOTempo);
                else if (m.tipo === 'fim') terminar(m.resultado);
                else if (m.tipo === 'erro') terminar(reprovarTodos(casos, { tipo: 'indisponivel', mensagem: m.mensagem }, '', performance.now() - inicio));
            };
            w.onerror = (e) => terminar(reprovarTodos(casos, { tipo: 'indisponivel', mensagem: `O executor de ${this.rotulo} falhou: ${e.message ?? 'erro desconhecido'}` }));
            w.postMessage({ tipo: 'rodar', codigo, casos, limites: lim });
        });
    }

    encerrar(): void {
        this.cancelar?.();
        this.worker?.terminate();
        this.worker = null;
    }
}
