/** fetch falso: o teste diz, para cada endereço, a sequência de respostas. Nada sai do Worker. */

export interface RespostaFalsa {
    status?: number;
    cabecalhos?: Record<string, string>;
    json?: unknown;
    /** Corpo cru; vale em vez de `json` (para simular "resposta que não é JSON"). */
    corpo?: string;
    /** Atraso no relógio falso, em ms. */
    atrasoMs?: number;
    /** Falha de rede (fetch rejeita). */
    rede?: boolean;
}

type Padrao = string | RegExp | ((url: string) => boolean);

interface Rota {
    padrao: Padrao;
    respostas: Array<RespostaFalsa | ((url: string, n: number) => RespostaFalsa)>;
    usadas: number;
    emAndamento: number;
    maximo: number;
}

export interface PedidoFalso {
    url: string;
    em: number;
}

export class RedeFalsa {
    readonly pedidos: PedidoFalso[] = [];
    private readonly rotas: Rota[] = [];

    constructor(private readonly agendar: (fn: () => void, ms: number) => void, private readonly agora: () => number, private readonly criarPromessa: <T>(f: (ok: (v: T) => void, erro: (e: unknown) => void) => void) => Promise<T>) {}

    /** Define as respostas de um endereço. A última se repete nos pedidos seguintes. */
    definir(padrao: Padrao, respostas: Rota['respostas'] | Rota['respostas'][number]): Rota {
        const rota: Rota = { padrao, respostas: Array.isArray(respostas) ? respostas : [respostas], usadas: 0, emAndamento: 0, maximo: 0 };
        this.rotas.push(rota);
        return rota;
    }

    pedidosA(padrao: string | RegExp): PedidoFalso[] {
        return this.pedidos.filter((p) => (typeof padrao === 'string' ? p.url.includes(padrao) : padrao.test(p.url)));
    }

    /** O maior número de pedidos ao mesmo endereço (a URL inteira, com a query). */
    get maximoPorUrl(): number {
        const contagem = new Map<string, number>();
        let maximo = 0;
        for (const p of this.pedidos) {
            const n = (contagem.get(p.url) ?? 0) + 1;
            contagem.set(p.url, n);
            maximo = Math.max(maximo, n);
        }
        return maximo;
    }

    readonly fetch = (entrada: unknown): Promise<unknown> => {
        const url = typeof entrada === 'string' ? entrada : String((entrada as { url?: unknown })?.url ?? entrada);
        this.pedidos.push({ url, em: this.agora() });
        // A definição mais nova vence: o teste pode trocar a resposta de um endereço no meio do caminho.
        const rota = [...this.rotas].reverse().find((r) => (typeof r.padrao === 'string' ? url.includes(r.padrao) : typeof r.padrao === 'function' ? r.padrao(url) : r.padrao.test(url)));
        if (!rota) return Promise.reject(new TypeError('Failed to fetch'));
        const n = rota.usadas++;
        const modelo = rota.respostas[Math.min(n, rota.respostas.length - 1)];
        const dados = typeof modelo === 'function' ? modelo(url, n) : modelo;
        rota.emAndamento++;
        rota.maximo = Math.max(rota.maximo, rota.emAndamento);
        return this.criarPromessa<unknown>((ok, erro) => {
            this.agendar(() => {
                rota.emAndamento--;
                if (dados.rede) erro(new TypeError('Failed to fetch'));
                else ok(montarResposta(dados));
            }, dados.atrasoMs ?? 0);
        });
    };
}

function montarResposta(d: RespostaFalsa): unknown {
    const status = d.status ?? 200;
    const cabecalhos = Object.fromEntries(Object.entries(d.cabecalhos ?? {}).map(([k, v]) => [k.toLowerCase(), v]));
    const texto = d.corpo ?? JSON.stringify(d.json ?? null);
    return {
        ok: status >= 200 && status < 300,
        status,
        statusText: '',
        headers: { get: (nome: string) => cabecalhos[String(nome).toLowerCase()] ?? null },
        text: () => Promise.resolve(texto),
        json: () =>
            new Promise((ok, erro) => {
                try {
                    ok(JSON.parse(texto));
                } catch {
                    erro(new SyntaxError('Unexpected token in JSON'));
                }
            }),
    };
}
