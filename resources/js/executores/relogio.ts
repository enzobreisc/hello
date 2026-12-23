/** Relógio falso: setTimeout, setInterval e Date.now só andam quando o teste manda ("avançar 300 ms"). */

export class Falha extends Error {
    constructor(mensagem: string) {
        super(mensagem);
        this.name = 'Falha';
    }
}

interface Temporizador {
    id: number;
    em: number;
    intervalo: number | null;
    fn: () => void;
    doJogador: boolean;
}

/** 1º de janeiro de 2015: o instante zero do Date.now falso. */
export const INICIO_DO_RELOGIO = 1_420_070_400_000;
const LIMITE_DE_DISPAROS = 20_000;

export class RelogioFalso {
    /** Milissegundos desde o início do teste. */
    tempo = 0;
    /** Quantos timers o código do jogador criou (os do próprio teste não contam). */
    criadosPeloJogador = 0;
    /** Maior número de timers do jogador pendentes ao mesmo tempo. */
    picoDoJogador = 0;
    intervalosCriados = 0;
    private proximoId = 1;
    private readonly fila = new Map<number, Temporizador>();

    constructor(private readonly drenar: () => Promise<void>) {}

    agendar(fn: () => void, ms: number, doJogador = false, repetir = false): number {
        const espera = Number.isFinite(Number(ms)) ? Math.max(0, Number(ms)) : 0;
        const id = this.proximoId++;
        this.fila.set(id, { id, em: this.tempo + espera, intervalo: repetir ? Math.max(1, espera) : null, fn, doJogador });
        if (doJogador) {
            this.criadosPeloJogador++;
            if (repetir) this.intervalosCriados++;
            this.picoDoJogador = Math.max(this.picoDoJogador, this.pendentesDoJogador);
        }
        return id;
    }

    limpar(id: unknown): void {
        if (typeof id === 'number') this.fila.delete(id);
    }

    get pendentes(): number {
        return this.fila.size;
    }

    get pendentesDoJogador(): number {
        let n = 0;
        for (const t of this.fila.values()) if (t.doJogador) n++;
        return n;
    }

    /** Date.now() do jogador. */
    get agora(): number {
        return INICIO_DO_RELOGIO + this.tempo;
    }

    /** Anda `ms` milissegundos, disparando cada timer na hora certa e deixando as promessas andarem entre um e outro. */
    async avancar(ms: number): Promise<void> {
        const alvo = this.tempo + Math.max(0, ms);
        let disparos = 0;
        await this.drenar();
        for (;;) {
            let proximo: Temporizador | null = null;
            for (const t of this.fila.values()) {
                if (t.em <= alvo && (proximo === null || t.em < proximo.em || (t.em === proximo.em && t.id < proximo.id))) proximo = t;
            }
            if (proximo === null) break;
            if (++disparos > LIMITE_DE_DISPAROS) throw new Falha('Timers demais: algum setInterval ou setTimeout se repete sem parar.');
            this.tempo = Math.max(this.tempo, proximo.em);
            if (proximo.intervalo === null) this.fila.delete(proximo.id);
            else proximo.em = this.tempo + proximo.intervalo;
            try {
                proximo.fn();
            } catch {
                // Como no navegador: um erro dentro do timer é só relatado e não para os outros.
            }
            await this.drenar();
        }
        this.tempo = alvo;
    }

    /** Date falso: new Date() e Date.now() leem o relógio do teste. */
    criarDate(DateReal: DateConstructor): DateConstructor {
        const relogio = this;
        const Falso = function (this: unknown, ...args: unknown[]) {
            if (!new.target) return new DateReal(relogio.agora).toString();
            return args.length === 0 ? new DateReal(relogio.agora) : new (DateReal as unknown as new (...a: unknown[]) => Date)(...args);
        } as unknown as DateConstructor;
        Object.setPrototypeOf(Falso, DateReal);
        (Falso as unknown as { prototype: unknown }).prototype = DateReal.prototype;
        Falso.now = () => relogio.agora;
        return Falso;
    }
}

/** Uma só chance de a fila de microtarefas esvaziar: a mensagem do canal só chega depois de todas elas. */
export function criarDrenador(MC: typeof MessageChannel): () => Promise<void> {
    const canal = new MC();
    const espera: Array<() => void> = [];
    canal.port1.onmessage = () => {
        const f = espera.shift();
        if (f) f();
    };
    (canal.port1 as unknown as { unref?: () => void }).unref?.();
    return () =>
        new Promise<void>((resolver) => {
            espera.push(resolver);
            canal.port2.postMessage(0);
        });
}
