import { LIMITE_DE_MENSAGEM, TEMPO_PADRAO_MS } from './tipos';
import type { EntradaDeExecucao, MensagemDoWorker, ResultadoDoTeste, SaidaDeExecucao } from './tipos';

/** O pedaço do Worker de que o anfitrião precisa (e que um Worker falso nos testes também tem). */
export interface WorkerLike {
    postMessage(mensagem: unknown): void;
    terminate(): void;
    onmessage: ((e: { data: unknown }) => void) | null;
    onerror: ((e: { message?: string }) => void) | null;
    onmessageerror: ((e: unknown) => void) | null;
}

export interface OpcoesDoAnfitriao {
    criarWorker?: () => WorkerLike;
    /** Troca o relógio de 2 s (nos testes). */
    temporizador?: { definir: (f: () => void, ms: number) => unknown; limpar: (id: unknown) => void };
    senha?: () => string;
}

function senhaAleatoria(): string {
    const c = globalThis.crypto;
    if (c && typeof c.randomUUID === 'function') return c.randomUUID();
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

export function criarWorkerDoJogo(): WorkerLike {
    return new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerLike;
}

/**
 * Roda a entrada num Web Worker novo e descartável: 2 s por teste (e para o código de cima do arquivo), depois
 * `terminate`. Só vale mensagem do Worker que traga a senha desta execução, então um postMessage forjado pelo
 * código do jogador não muda nenhum resultado.
 */
export function executarNoWorker(entrada: EntradaDeExecucao, opcoes: OpcoesDoAnfitriao = {}): Promise<SaidaDeExecucao> {
    const limiteMs = Math.min(entrada.tempoMs ?? TEMPO_PADRAO_MS, entrada.restricoes?.tempo_ms && entrada.restricoes.tempo_ms > 0 ? entrada.restricoes.tempo_ms : TEMPO_PADRAO_MS, TEMPO_PADRAO_MS);
    const definir = opcoes.temporizador?.definir ?? ((f, ms) => globalThis.setTimeout(f, ms));
    const limpar = opcoes.temporizador?.limpar ?? ((id) => globalThis.clearTimeout(id as number));
    const n = (opcoes.senha ?? senhaAleatoria)();
    const inicio = Date.now();

    return new Promise<SaidaDeExecucao>((resolver) => {
        let worker: WorkerLike;
        try {
            worker = (opcoes.criarWorker ?? criarWorkerDoJogo)();
        } catch {
            resolver(tudoFalhou(entrada, [], 'Não foi possível iniciar o executor neste navegador.', false, inicio));
            return;
        }

        const feitos: ResultadoDoTeste[] = [];
        const saida: string[] = [];
        let atual: string | null = null;
        let relogio: unknown = null;
        let terminado = false;

        const encerrar = (resultado: SaidaDeExecucao) => {
            if (terminado) return;
            terminado = true;
            limpar(relogio);
            worker.onmessage = null;
            worker.onerror = null;
            worker.onmessageerror = null;
            try {
                worker.terminate();
            } catch {
                // Já encerrado.
            }
            resolver(resultado);
        };

        const interromper = (motivo: string) => {
            const completos = entrada.testes.map((t) => feitos.find((f) => f.id === t.id) ?? null);
            const resultados = entrada.testes.map((t, i) => {
                const pronto = completos[i];
                if (pronto) return pronto;
                const travou = atual === t.id || (atual === null && completos.slice(0, i).every((c) => c !== null) && i === completos.filter((c) => c !== null).length);
                return { id: t.id, nome: t.nome, passou: false, mensagem: travou ? motivo : 'Não rodou: um teste antes deste travou o executor.' };
            });
            encerrar({ resultados, desafio: [], saida, erroDeCodigo: atual === null ? motivo : null, duracaoMs: Date.now() - inicio, interrompido: true });
        };

        const armar = () => {
            limpar(relogio);
            relogio = definir(() => interromper(`Tempo esgotado: passou de ${limiteMs / 1000} s. Procure um laço infinito ou uma espera que nunca termina.`), limiteMs);
        };

        worker.onmessage = (e) => {
            const msg = e.data as MensagemDoWorker | null;
            // Mensagem sem a senha da execução é descartada: pode ter vindo do código do jogador.
            if (!msg || typeof msg !== 'object' || msg.n !== n) return;
            if (msg.tipo === 'inicio') {
                atual = String(msg.id);
                armar();
            } else if (msg.tipo === 'teste') {
                const r = msg.resultado;
                feitos.push({ id: String(r.id), nome: String(r.nome), passou: r.passou === true, mensagem: typeof r.mensagem === 'string' ? r.mensagem.slice(0, LIMITE_DE_MENSAGEM) : null });
                if (Array.isArray(msg.saida)) saida.push(...msg.saida.slice(0, 60).map((l) => String(l).slice(0, 240)));
                atual = null;
                armar();
            } else if (msg.tipo === 'fim') {
                encerrar(normalizar(entrada, msg.saida, inicio));
            }
        };
        worker.onerror = (e) => interromper(`O executor foi interrompido: ${e?.message ?? 'erro no Worker'}. Se o código cria listas ou textos enormes, reduza.`);
        worker.onmessageerror = () => interromper('O executor recebeu uma mensagem que não entendeu.');

        armar();
        worker.postMessage({ tipo: 'rodar', n, entrada });
    });
}

function tudoFalhou(entrada: EntradaDeExecucao, saida: string[], motivo: string, interrompido: boolean, inicio: number): SaidaDeExecucao {
    return {
        resultados: entrada.testes.map((t) => ({ id: t.id, nome: t.nome, passou: false, mensagem: motivo })),
        desafio: [],
        saida,
        erroDeCodigo: motivo,
        duracaoMs: Date.now() - inicio,
        interrompido,
    };
}

/** Confere a forma do que o Worker devolveu: um resultado por teste, na ordem, com textos curtos. */
function normalizar(entrada: EntradaDeExecucao, bruto: SaidaDeExecucao, inicio: number): SaidaDeExecucao {
    const porId = new Map((Array.isArray(bruto?.resultados) ? bruto.resultados : []).map((r) => [String(r.id), r]));
    return {
        resultados: entrada.testes.map((t) => {
            const r = porId.get(t.id);
            return { id: t.id, nome: t.nome, passou: r?.passou === true, mensagem: r && typeof r.mensagem === 'string' ? r.mensagem.slice(0, LIMITE_DE_MENSAGEM) : r ? null : 'Sem resultado deste teste.' };
        }),
        desafio: (Array.isArray(bruto?.desafio) ? bruto.desafio : []).slice(0, 20).map((d) => ({ chave: String(d.chave), descricao: String(d.descricao).slice(0, 200), passou: d.passou === true, mensagem: typeof d.mensagem === 'string' ? d.mensagem.slice(0, LIMITE_DE_MENSAGEM) : null })),
        saida: (Array.isArray(bruto?.saida) ? bruto.saida : []).slice(0, 61).map((l) => String(l).slice(0, 240)),
        erroDeCodigo: typeof bruto?.erroDeCodigo === 'string' ? bruto.erroDeCodigo.slice(0, LIMITE_DE_MENSAGEM) : null,
        duracaoMs: Date.now() - inicio,
        interrompido: false,
    };
}
