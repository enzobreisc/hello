import { DocumentoFalso } from './dom';
import { RedeFalsa } from './rede';
import { Falha, RelogioFalso, criarDrenador } from './relogio';
import { LIMITE_DE_CARACTERES_POR_LINHA, LIMITE_DE_LINHAS_DE_SAIDA } from './tipos';

/** Peças reais que o executor guarda antes de qualquer bloqueio. O código do jogador nunca as recebe. */
export interface Nativos {
    Function: FunctionConstructor;
    Date: DateConstructor;
    MessageChannel: typeof MessageChannel;
}

export function nativosDoEscopo(escopo: Record<string, unknown>): Nativos {
    return { Function: escopo.Function as FunctionConstructor, Date: escopo.Date as DateConstructor, MessageChannel: escopo.MessageChannel as typeof MessageChannel };
}

/** Onde o console do jogador escreve: limitado em linhas e em tamanho. */
export class SaidaDeConsole {
    readonly linhas: string[] = [];
    truncada = false;

    escrever(texto: string): void {
        if (this.linhas.length >= LIMITE_DE_LINHAS_DE_SAIDA) {
            this.truncada = true;
            return;
        }
        this.linhas.push(texto.length > LIMITE_DE_CARACTERES_POR_LINHA ? `${texto.slice(0, LIMITE_DE_CARACTERES_POR_LINHA)}…` : texto);
    }
}

const NOMES_SEGUROS = [
    'Object', 'Array', 'Math', 'JSON', 'Number', 'String', 'Boolean', 'Symbol', 'Map', 'Set', 'WeakMap', 'WeakSet', 'Error', 'TypeError', 'RangeError', 'SyntaxError', 'ReferenceError',
    'EvalError', 'URIError', 'RegExp', 'Reflect', 'Proxy', 'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'encodeURIComponent', 'decodeURIComponent', 'encodeURI', 'decodeURI', 'Intl',
    'BigInt', 'ArrayBuffer', 'DataView', 'Uint8Array', 'Int32Array', 'Float64Array', 'Uint32Array', 'URL', 'URLSearchParams', 'NaN', 'Infinity', 'undefined',
] as const;

/** Nomes que o código do jogador enxerga sempre como bloqueados, sem importar o que o escopo real tenha. */
const FUNCOES_BLOQUEADAS = ['XMLHttpRequest', 'WebSocket', 'EventSource', 'Worker', 'SharedWorker', 'importScripts', 'postMessage', 'alert', 'open', 'close'] as const;
const OBJETOS_BLOQUEADOS = ['localStorage', 'sessionStorage', 'indexedDB', 'caches', 'navigator', 'location'] as const;

function bloqueada(nome: string): () => never {
    return function bloqueado(): never {
        throw new Error(`${nome} está bloqueado neste executor: o código roda isolado, sem página, rede nem armazenamento.`);
    };
}

function objetoBloqueado(nome: string): object {
    const erro = () => {
        throw new Error(`${nome} está bloqueado neste executor: o código roda isolado, sem página, rede nem armazenamento.`);
    };
    return new Proxy({}, { get: erro, set: erro, has: () => true, apply: erro });
}

function formatar(valor: unknown): string {
    if (typeof valor === 'string') return valor;
    if (typeof valor === 'function') return `[função ${valor.name || 'anônima'}]`;
    if (valor instanceof Error) return `${valor.name}: ${valor.message}`;
    try {
        const json = JSON.stringify(valor);
        return json === undefined ? String(valor) : json;
    } catch {
        return String(valor);
    }
}

export interface Chamada {
    args: unknown[];
    ctx: unknown;
    em: number;
}

export type Espiao = ((this: unknown, ...args: unknown[]) => unknown) & { chamadas: Chamada[] };

export interface Rastreador {
    estado: 'pendente' | 'resolvida' | 'rejeitada';
    valor: unknown;
    erro: unknown;
}

/**
 * Tudo o que um teste usa: relógio, rede, DOM, console e a função `usuario`, que roda o código do jogador
 * com tudo isso no lugar das peças reais. Cada teste cria o seu, então nada vaza de um teste para outro.
 */
export class Ambiente {
    readonly relogio: RelogioFalso;
    readonly rede: RedeFalsa;
    readonly documento = new DocumentoFalso();
    readonly asserts: string[] = [];
    readonly violacoes = new Set<string>();
    readonly metricas: Record<string, number> = {};
    readonly drenar: () => Promise<void>;

    constructor(
        private readonly nativos: Nativos,
        private readonly codigo: string,
        private readonly saida: SaidaDeConsole | null,
        drenar?: () => Promise<void>,
    ) {
        this.drenar = drenar ?? criarDrenador(nativos.MessageChannel);
        this.relogio = new RelogioFalso(this.drenar);
        this.rede = new RedeFalsa(
            (fn, ms) => this.relogio.agendar(fn, ms, false),
            () => this.relogio.tempo,
            (f) => new Promise(f),
        );
    }

    /** Anota uma medida; o maior valor de todos os testes é o que vale. */
    metrica(nome: string, valor: number): void {
        this.metricas[nome] = Math.max(this.metricas[nome] ?? 0, valor);
    }

    /** Roda o código do jogador (de novo, do zero) e devolve o que ele definiu com esses nomes. */
    usuario(...nomes: string[]): Record<string, any> {
        const { nomes: parametros, valores } = this.pecas();
        const retorno = nomes.map((n) => `${JSON.stringify(n)}: typeof ${n} === 'undefined' ? undefined : ${n}`).join(', ');
        const corpo = `'use strict';\n${this.codigo}\n;return { ${retorno} };`;
        let executar: (...a: unknown[]) => Record<string, unknown>;
        try {
            executar = new this.nativos.Function(...parametros, corpo) as typeof executar;
        } catch (e) {
            throw new Falha(`Erro de sintaxe no seu código: ${(e as Error).message}`);
        }
        let achados: Record<string, unknown>;
        try {
            achados = executar.apply(undefined, valores);
        } catch (e) {
            throw new Falha(`Seu código deu erro ao rodar: ${formatar(e)}`);
        }
        for (const n of nomes) {
            if (typeof achados[n] === 'undefined') throw new Falha(`Não encontrei "${n}" no seu código. Ela precisa estar definida no arquivo.`);
        }
        return achados;
    }

    /** Só confere a sintaxe e roda o código uma vez, sem testes (a saída do console aparece para o jogador). */
    prepararCodigo(): void {
        this.usuario();
    }

    espiar(impl?: (...args: any[]) => unknown): Espiao {
        const relogio = this.relogio;
        const f = function (this: unknown, ...args: unknown[]) {
            f.chamadas.push({ args, ctx: this, em: relogio.tempo });
            return impl ? impl.apply(this, args) : undefined;
        } as Espiao;
        f.chamadas = [];
        return f;
    }

    rastrear(promessa: unknown): Rastreador {
        const r: Rastreador = { estado: 'pendente', valor: undefined, erro: undefined };
        Promise.resolve(promessa).then(
            (v) => {
                r.estado = 'resolvida';
                r.valor = v;
            },
            (e) => {
                r.estado = 'rejeitada';
                r.erro = e;
            },
        );
        return r;
    }

    verdade(condicao: unknown, mensagem: string): void {
        if (!condicao) throw new Falha(mensagem);
    }

    igual(real: unknown, esperado: unknown, mensagem: string): void {
        if (!Object.is(real, esperado)) throw new Falha(`${mensagem} (veio ${formatar(real)}, o esperado era ${formatar(esperado)}).`);
    }

    profundo(real: unknown, esperado: unknown, mensagem: string): void {
        const a = formatar(real);
        const b = formatar(esperado);
        if (a !== b) throw new Falha(`${mensagem} (veio ${a}, o esperado era ${b}).`);
    }

    falhar(mensagem: string): never {
        throw new Falha(mensagem);
    }

    formatar = formatar;

    private pecas(): { nomes: string[]; valores: unknown[] } {
        const relogio = this.relogio;
        const comoFuncao = (fn: unknown, nome: string): (() => void) => {
            if (typeof fn !== 'function') throw new TypeError(`${nome} só aceita uma função (texto de código não roda aqui).`);
            return fn as () => void;
        };
        const setTimeoutFalso = (fn: unknown, ms?: number, ...args: unknown[]) => {
            const f = comoFuncao(fn, 'setTimeout');
            return relogio.agendar(() => (f as (...a: unknown[]) => void)(...args), ms ?? 0, true);
        };
        const setIntervalFalso = (fn: unknown, ms?: number, ...args: unknown[]) => {
            const f = comoFuncao(fn, 'setInterval');
            this.violacoes.add('setInterval');
            return relogio.agendar(() => (f as (...a: unknown[]) => void)(...args), ms ?? 0, true, true);
        };
        const limpar = (id: unknown) => relogio.limpar(id);
        const violacoes = this.violacoes;
        const PromiseObservada = new Proxy(Promise, {
            get(alvo, chave, receptor) {
                if (chave === 'all') {
                    violacoes.add('Promise.all');
                }
                return Reflect.get(alvo, chave, alvo === receptor ? alvo : receptor);
            },
        });
        const saida = this.saida;
        const asserts = this.asserts;
        const registrar = (...args: unknown[]) => saida?.escrever(args.map(formatar).join(' '));
        const consoleFalso = {
            log: registrar, info: registrar, warn: registrar, error: registrar, debug: registrar, trace: registrar, table: registrar,
            assert: (condicao: unknown, ...resto: unknown[]) => {
                if (!condicao) {
                    const texto = resto.map(formatar).join(' ') || 'asserção falhou';
                    asserts.push(texto);
                    saida?.escrever(`Asserção falhou: ${texto}`);
                }
            },
        };
        const requestAnimationFrame = (fn: unknown) => relogio.agendar(() => (comoFuncao(fn, 'requestAnimationFrame') as (t: number) => void)(relogio.tempo), 16, true);

        const fakes: Record<string, unknown> = {
            setTimeout: setTimeoutFalso,
            clearTimeout: limpar,
            setInterval: setIntervalFalso,
            clearInterval: limpar,
            requestAnimationFrame,
            cancelAnimationFrame: limpar,
            Date: relogio.criarDate(this.nativos.Date),
            fetch: this.rede.fetch,
            document: this.documento,
            console: consoleFalso,
            Promise: PromiseObservada,
            performance: { now: () => relogio.tempo },
        };
        // O "global" do jogador: só peças seguras da linguagem mais as falsas. Nunca o escopo real.
        const global: Record<string, unknown> = {};
        for (const nome of NOMES_SEGUROS) global[nome] = (globalThis as Record<string, unknown>)[nome];
        Object.assign(global, fakes);
        for (const nome of FUNCOES_BLOQUEADAS) global[nome] = bloqueada(nome);
        for (const nome of OBJETOS_BLOQUEADOS) global[nome] = objetoBloqueado(nome);
        for (const nome of ['globalThis', 'self', 'window', 'top', 'parent', 'frames', 'global']) global[nome] = global;

        // Vira parâmetro da função do jogador (e some do escopo real) tudo o que não é peça segura da linguagem.
        const nomes = Object.keys(global).filter((n) => !(NOMES_SEGUROS as readonly string[]).includes(n));
        return { nomes, valores: nomes.map((n) => global[n]) };
    }
}
