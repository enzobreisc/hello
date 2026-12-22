/**
 * O traço do interpretador de Assembly (docs/montador.md), reproduzido no navegador.
 * Existe uma única versão das regras: aqui só se aplicam os `antes`/`depois` que o servidor mandou.
 */

export type Mudanca = [antes: number, depois: number];

export interface PassoDoTraco {
    n: number;
    ip: number;
    linha: number;
    registradores?: Record<string, Mudanca>;
    flags?: Record<string, Mudanca>;
    memoria?: { endereco: number; antes: number; depois: number }[];
    pilha?: (
        | { op: 'empilhar'; endereco: number; antes: number; valor: number }
        | { op: 'desempilhar'; endereco: number; valor: number }
    )[];
    saida?: string;
}

export interface EstadoInicialDoTraco {
    registradores: Record<string, number>;
    flags: Record<string, number>;
    memoria: { inicio: number; bytes: number[] };
    saida: string;
}

export interface Traco {
    versao: number;
    status: 'concluido' | 'interrompido' | 'erro' | 'erro_de_montagem';
    encerramento: string | null;
    mensagem: string | null;
    erro: { linha: number | null; mensagem: string } | null;
    limites: { instrucoes: number; memoria: number };
    instrucoes: { ip: number; linha: number; texto: string }[];
    simbolos: {
        dados: Record<string, { endereco: number; tam: number; bytes: number }>;
        rotulos: Record<string, number>;
    };
    inicial: EstadoInicialDoTraco | null;
    passos: PassoDoTraco[];
    final: {
        registradores: Record<string, number>;
        flags: Record<string, number>;
        saida: string;
        instrucoes: number;
        profundidade_da_pilha: number;
    } | null;
}

export const REGISTRADORES = ['AX', 'BX', 'CX', 'DX', 'SI', 'DI', 'BP', 'SP', 'DS', 'ES', 'SS', 'CS'] as const;
export const FLAGS = ['CF', 'PF', 'AF', 'ZF', 'SF', 'OF'] as const;

/** Confere o mínimo para o navegador não quebrar com uma resposta que não é um traço. */
export function ehTraco(valor: unknown): valor is Traco {
    if (typeof valor !== 'object' || valor === null) {
        return false;
    }
    const t = valor as Record<string, unknown>;
    return typeof t.status === 'string' && Array.isArray(t.passos) && Array.isArray(t.instrucoes);
}

export interface PalavraDaPilha {
    endereco: number;
    valor: number;
}

/**
 * Estado da máquina num passo. Mutável de propósito: avançar e voltar mexem só no que o passo
 * mudou, então um traço de 10.000 passos não copia a memória a cada clique.
 */
export class Reprodutor {
    passo = 0;
    registradores: Record<string, number>;
    flags: Record<string, number>;
    memoria: Uint8Array;
    pilha: PalavraDaPilha[] = [];
    saida: string;

    constructor(readonly traco: Traco) {
        const inicial = traco.inicial;
        this.registradores = { ...(inicial?.registradores ?? {}) };
        this.flags = { ...(inicial?.flags ?? {}) };
        this.memoria = new Uint8Array(traco.limites?.memoria ?? 65536);
        this.saida = inicial?.saida ?? '';
        if (inicial) {
            const { inicio, bytes } = inicial.memoria;
            for (let i = 0; i < bytes.length; i++) {
                this.memoria[(inicio + i) % this.memoria.length] = bytes[i] & 0xff;
            }
        }
    }

    get total(): number {
        return this.traco.passos.length;
    }

    /** O passo que acabou de rodar (o último aplicado), ou null no começo. */
    get atual(): PassoDoTraco | null {
        return this.passo === 0 ? null : (this.traco.passos[this.passo - 1] ?? null);
    }

    /** A próxima instrução a rodar, ou null depois do último passo. */
    get proxima(): PassoDoTraco | null {
        return this.traco.passos[this.passo] ?? null;
    }

    avancar(): boolean {
        const p = this.traco.passos[this.passo];
        if (!p) {
            return false;
        }
        for (const [nome, [, depois]] of Object.entries(p.registradores ?? {})) {
            this.registradores[nome] = depois;
        }
        for (const [nome, [, depois]] of Object.entries(p.flags ?? {})) {
            this.flags[nome] = depois;
        }
        for (const m of p.memoria ?? []) {
            this.memoria[m.endereco % this.memoria.length] = m.depois & 0xff;
        }
        for (const op of p.pilha ?? []) {
            if (op.op === 'empilhar') {
                this.pilha.push({ endereco: op.endereco, valor: op.valor });
            } else {
                this.pilha.pop();
            }
        }
        this.saida += p.saida ?? '';
        this.passo++;
        return true;
    }

    voltar(): boolean {
        if (this.passo === 0) {
            return false;
        }
        const p = this.traco.passos[this.passo - 1];
        for (const [nome, [antes]] of Object.entries(p.registradores ?? {})) {
            this.registradores[nome] = antes;
        }
        for (const [nome, [antes]] of Object.entries(p.flags ?? {})) {
            this.flags[nome] = antes;
        }
        // De trás para a frente: dois bytes do mesmo endereço voltam ao valor mais antigo.
        for (const m of [...(p.memoria ?? [])].reverse()) {
            this.memoria[m.endereco % this.memoria.length] = m.antes & 0xff;
        }
        for (const op of [...(p.pilha ?? [])].reverse()) {
            if (op.op === 'empilhar') {
                this.pilha.pop();
            } else {
                this.pilha.push({ endereco: op.endereco, valor: op.valor });
            }
        }
        const s = p.saida ?? '';
        if (s !== '') {
            this.saida = this.saida.slice(0, this.saida.length - s.length);
        }
        this.passo--;
        return true;
    }

    irPara(alvo: number): void {
        const destino = Math.max(0, Math.min(alvo, this.total));
        while (this.passo < destino && this.avancar());
        while (this.passo > destino && this.voltar());
    }

    /** Registradores e flags que o passo atual mudou (para destacar na tela). */
    mudancas(): { registradores: Set<string>; flags: Set<string>; memoria: Set<number> } {
        const p = this.atual;
        return {
            registradores: new Set(Object.keys(p?.registradores ?? {})),
            flags: new Set(Object.keys(p?.flags ?? {})),
            memoria: new Set((p?.memoria ?? []).map((m) => m.endereco % this.memoria.length)),
        };
    }
}

export function hex(valor: number, digitos = 4): string {
    return (valor >>> 0).toString(16).toUpperCase().padStart(digitos, '0');
}
