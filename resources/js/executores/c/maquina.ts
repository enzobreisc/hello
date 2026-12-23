import { ErroDeCompilacao, FalhaC } from './erros';
import { Gerador } from './gerador';
import { criarBuiltins } from './libc';
import { analisar } from './parser';
import { BASE_FUNCOES, Runtime, SaidaC } from './runtime';

export interface OpcoesDaMaquina {
    memoriaMb?: number;
    tempoMs?: number;
}

/** Um programa C compilado, pronto para o corretor chamar funções dele. */
export class MaquinaC {
    readonly rt: Runtime;
    private modulo: Record<string, (...a: number[]) => number>;
    private readonly gerador: Gerador;
    private readonly tempoMs: number;

    private constructor(fonte: string, op: OpcoesDaMaquina) {
        this.tempoMs = op.tempoMs ?? 2000;
        const programa = analisar(fonte);
        this.rt = new Runtime({ memoriaMb: op.memoriaMb ?? 64, prazo: performance.now() + this.tempoMs, linha: () => 0 });
        const builtins = criarBuiltins();
        const rt = this.rt;
        for (const [nome, b] of Object.entries(builtins)) rt.bi[nome] = (...a: any[]) => b.impl(rt, ...a);
        this.gerador = new Gerador(programa, rt, builtins);
        const { fonte: js } = this.gerador.gerar();
        rt.iniciarMonte();
        // eslint-disable-next-line @typescript-eslint/no-implied-eval
        this.modulo = new Function('$R', js)(rt) as Record<string, (...a: number[]) => number>;
        this.gerador.tabelaDeFuncoes.forEach((f, i) => {
            rt.funcoes[i] = f.builtin ? (...a: number[]) => f.builtin!.impl(rt, ...a) as number : this.modulo[f.nome];
        });
        this.executar(() => this.modulo.$iniciarGlobais());
    }

    static compilar(fonte: string, op: OpcoesDaMaquina = {}): MaquinaC {
        return new MaquinaC(fonte, op);
    }

    tem(nome: string): boolean {
        return typeof this.modulo[nome] === 'function';
    }

    enderecoDe(nome: string): number {
        return this.gerador.enderecoDeFuncao(nome) ?? BASE_FUNCOES;
    }

    private executar<T>(f: () => T): T | undefined {
        try {
            return f();
        } catch (e) {
            if (e instanceof SaidaC) return undefined;
            if (e instanceof RangeError && /call stack/i.test(e.message)) {
                throw new FalhaC('Erro de memória (AddressSanitizer: stack-overflow): recursão funda demais estourou a pilha. Troque a recursão por um laço.', 'memoria', this.rt.linha());
            }
            throw e;
        }
    }

    /** Chama uma função do programa. Falhas viram FalhaC. */
    chamar(nome: string, ...args: number[]): number {
        const f = this.modulo[nome];
        if (typeof f !== 'function') throw new ErroDeCompilacao(`a função '${nome}' não existe no seu código (undefined reference to '${nome}')`, null);
        this.rt.prazo = performance.now() + this.tempoMs;
        return (this.executar(() => f(...args)) ?? 0) as number;
    }

    saida(): string {
        return this.rt.lerSaida();
    }

    /** Volta ao estado de recém-compilado: monte vazio, globais zerados, saída limpa. */
    reiniciar(): void {
        this.rt.reiniciarMonte();
        this.rt.zerarGlobais();
        this.executar(() => this.modulo.$iniciarGlobais());
    }
}
