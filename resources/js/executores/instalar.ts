import { nativosDoEscopo } from './ambiente';
import { executarCasos } from './nucleo';
import type { MensagemParaOWorker, SaidaDeExecucao } from './tipos';

type Escopo = Record<string, any>;

const LIMITE_DE_TEXTO = 5_000_000;
const LIMITE_DE_BYTES = 64 * 1024 * 1024;
const LIMITE_DE_ELEMENTOS = 16 * 1024 * 1024;

function bloqueado(nome: string): () => never {
    return function () {
        throw new Error(`${nome} está bloqueado neste executor: o código roda isolado, sem página, rede nem armazenamento.`);
    };
}

function definir(alvo: object, chave: string | symbol, valor: unknown): void {
    try {
        Object.defineProperty(alvo, chave, { value: valor, writable: false, configurable: true, enumerable: false });
    } catch {
        // Propriedade que o ambiente não deixa trocar: o código do jogador também não a alcança.
    }
}

/**
 * Tira do escopo do Worker tudo o que levaria o código do jogador para fora: rede, scripts, código dinâmico,
 * canais de mensagem e armazenamento. Roda uma vez, antes do código do jogador. O Worker já não tem página,
 * cookies nem localStorage; aqui se fecham os caminhos que sobram.
 */
export function endurecer(escopo: Escopo): void {
    for (const nome of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'Worker', 'SharedWorker', 'WebTransport', 'indexedDB', 'caches', 'BroadcastChannel', 'postMessage', 'close', 'WebAssembly']) {
        definir(escopo, nome, bloqueado(nome));
    }

    // Código dinâmico: eval e todo caminho até o construtor de Function (comum, async, gerador e gerador assíncrono).
    const semCodigoDinamico = function () {
        throw new EvalError('Código dinâmico (eval, new Function) está bloqueado neste executor.');
    };
    // Lidos antes de trocar o global Function (senão seria o protótipo do bloqueio).
    const protos = [Function.prototype, Object.getPrototypeOf(async function () {}), Object.getPrototypeOf(function* () {}), Object.getPrototypeOf(async function* () {})];
    definir(escopo, 'eval', semCodigoDinamico);
    definir(escopo, 'Function', semCodigoDinamico);
    for (const proto of protos) {
        try {
            Object.defineProperty(proto, 'constructor', { value: semCodigoDinamico, writable: false, configurable: false });
        } catch {
            // Já bloqueado.
        }
    }

    // Alocações enormes de uma vez só viram erro comum em vez de derrubar o Worker (o resto o relógio de 2 s pega).
    const limitarTexto = (nome: 'repeat' | 'padStart' | 'padEnd') => {
        const original = String.prototype[nome] as (...a: unknown[]) => string;
        definir(String.prototype, nome, function (this: string, ...a: unknown[]) {
            const alvo = nome === 'repeat' ? String(this).length * Number(a[0]) : Number(a[0]);
            if (alvo > LIMITE_DE_TEXTO) throw new RangeError('Texto grande demais para este executor (limite de memória).');
            return original.apply(this, a);
        });
    };
    limitarTexto('repeat');
    limitarTexto('padStart');
    limitarTexto('padEnd');
    const limitar = (nome: string, limite: number) => {
        const original = escopo[nome];
        if (typeof original !== 'function') return;
        definir(
            escopo,
            nome,
            new Proxy(original, {
                construct(alvo, args, novo) {
                    if (typeof args[0] === 'number' && args[0] > limite) throw new RangeError('Memória demais pedida de uma vez (limite do executor).');
                    return Reflect.construct(alvo, args, novo);
                },
            }),
        );
    };
    limitar('ArrayBuffer', LIMITE_DE_BYTES);
    for (const nome of ['Uint8Array', 'Int8Array', 'Uint8ClampedArray', 'Int16Array', 'Uint16Array', 'Int32Array', 'Uint32Array', 'Float32Array', 'Float64Array']) limitar(nome, LIMITE_DE_ELEMENTOS);
}

function saidaDeErro(mensagem: string): SaidaDeExecucao {
    return { resultados: [], desafio: [], saida: [], erroDeCodigo: mensagem, duracaoMs: 0, interrompido: false };
}

/**
 * Liga o executor ao escopo de um Worker. Guarda as peças reais, espera UMA mensagem `rodar`, endurece o escopo e
 * devolve só mensagens marcadas com a senha `n` dessa execução (o jogador nunca a vê).
 */
export function instalar(escopo: Escopo): void {
    const nativos = nativosDoEscopo(escopo);
    const postar = (escopo.postMessage as (m: unknown) => void).bind(escopo);
    escopo.onmessage = (ev: { data: MensagemParaOWorker }) => {
        escopo.onmessage = null;
        const msg = ev.data;
        if (!msg || msg.tipo !== 'rodar' || typeof msg.n !== 'string') return;
        const n = msg.n;
        endurecer(escopo);
        executarCasos(msg.entrada, nativos, {
            inicio: (id) => postar({ n, tipo: 'inicio', id }),
            teste: (resultado, saida) => postar({ n, tipo: 'teste', resultado, saida }),
            agora: () => (typeof escopo.performance?.now === 'function' ? escopo.performance.now() : 0),
        }).then(
            (saida) => postar({ n, tipo: 'fim', saida }),
            (e: unknown) => postar({ n, tipo: 'fim', saida: saidaDeErro(`O executor falhou: ${e instanceof Error ? e.message : String(e)}`) }),
        );
    };
}
