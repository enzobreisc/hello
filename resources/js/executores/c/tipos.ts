/** Tipos de C num alvo de 32 bits (como o WebAssembly): int, long e ponteiro têm 4 bytes; size_t é unsigned de 32 bits. */

export interface Campo {
    nome: string;
    tipo: Tipo;
    deslocamento: number;
}

export interface DefStruct {
    tag: string | null;
    uniao: boolean;
    campos: Campo[];
    tamanho: number;
    alinhamento: number;
    completo: boolean;
}

export type Tipo =
    | { k: 'void' }
    | { k: 'int'; bytes: 1 | 2 | 4 | 8; sinal: boolean }
    | { k: 'float'; bytes: 4 | 8 }
    | { k: 'ptr'; para: Tipo }
    | { k: 'array'; de: Tipo; n: number | null }
    | { k: 'struct'; def: DefStruct }
    | { k: 'func'; ret: Tipo; params: Tipo[]; variadica: boolean };

export const VOID: Tipo = { k: 'void' };
export const CHAR: Tipo = { k: 'int', bytes: 1, sinal: true };
export const UCHAR: Tipo = { k: 'int', bytes: 1, sinal: false };
export const SHORT: Tipo = { k: 'int', bytes: 2, sinal: true };
export const USHORT: Tipo = { k: 'int', bytes: 2, sinal: false };
export const INT: Tipo = { k: 'int', bytes: 4, sinal: true };
export const UINT: Tipo = { k: 'int', bytes: 4, sinal: false };
export const LLONG: Tipo = { k: 'int', bytes: 8, sinal: true };
export const ULLONG: Tipo = { k: 'int', bytes: 8, sinal: false };
export const FLOAT: Tipo = { k: 'float', bytes: 4 };
export const DOUBLE: Tipo = { k: 'float', bytes: 8 };

export const ptr = (para: Tipo): Tipo => ({ k: 'ptr', para });
export const array = (de: Tipo, n: number | null): Tipo => ({ k: 'array', de, n });

export function tamanhoDe(t: Tipo): number {
    switch (t.k) {
        case 'void':
            return 1;
        case 'int':
        case 'float':
            return t.bytes;
        case 'ptr':
            return 4;
        case 'array':
            return (t.n ?? 0) * tamanhoDe(t.de);
        case 'struct':
            return t.def.tamanho;
        case 'func':
            return 1;
    }
}

export function alinhamentoDe(t: Tipo): number {
    switch (t.k) {
        case 'int':
        case 'float':
            return t.bytes;
        case 'ptr':
            return 4;
        case 'array':
            return alinhamentoDe(t.de);
        case 'struct':
            return t.def.alinhamento;
        default:
            return 1;
    }
}

export const ehInteiro = (t: Tipo) => t.k === 'int';
export const ehFloat = (t: Tipo) => t.k === 'float';
export const ehPonteiro = (t: Tipo) => t.k === 'ptr';
export const ehAritmetico = (t: Tipo) => t.k === 'int' || t.k === 'float';
export const ehEscalar = (t: Tipo) => t.k === 'int' || t.k === 'float' || t.k === 'ptr';

/** Vetores e funções viram ponteiros quando usados como valor. */
export function decair(t: Tipo): Tipo {
    if (t.k === 'array') return ptr(t.de);
    if (t.k === 'func') return ptr(t);
    return t;
}

export function nomeDoTipo(t: Tipo): string {
    switch (t.k) {
        case 'void':
            return 'void';
        case 'int': {
            const base = t.bytes === 1 ? 'char' : t.bytes === 2 ? 'short' : t.bytes === 4 ? 'int' : 'long long';
            return (t.sinal ? '' : 'unsigned ') + base;
        }
        case 'float':
            return t.bytes === 4 ? 'float' : 'double';
        case 'ptr':
            return nomeDoTipo(t.para) + ' *';
        case 'array':
            return `${nomeDoTipo(t.de)}[${t.n ?? ''}]`;
        case 'struct':
            return `${t.def.uniao ? 'union' : 'struct'} ${t.def.tag ?? '(sem nome)'}`;
        case 'func':
            return `${nomeDoTipo(t.ret)} (função)`;
    }
}

export function mesmoTipo(a: Tipo, b: Tipo): boolean {
    if (a.k !== b.k) return false;
    switch (a.k) {
        case 'int':
            return a.bytes === (b as typeof a).bytes && a.sinal === (b as typeof a).sinal;
        case 'float':
            return a.bytes === (b as typeof a).bytes;
        case 'ptr':
            return mesmoTipo(a.para, (b as typeof a).para);
        case 'struct':
            return a.def === (b as typeof a).def;
        case 'array':
            return mesmoTipo(a.de, (b as typeof a).de);
        default:
            return true;
    }
}
