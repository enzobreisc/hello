import type { Runtime } from './runtime';
import { SaidaC } from './runtime';
import type { Tipo } from './tipos';
import { CHAR, DOUBLE, INT, UINT, VOID, ptr } from './tipos';

export interface Builtin {
    ret: Tipo;
    params: Tipo[];
    variadica?: boolean;
    /** Parâmetros fixos primeiro; se `variadica`, o último argumento é a lista dos extras. */
    impl: (rt: Runtime, ...args: any[]) => number | void;
}

const PCHAR = ptr(CHAR);
const PVOID = ptr(VOID);

/** printf do C: %d %i %u %x %X %o %c %s %p %f %e %g %% com largura, precisão e flags. */
export function formatar(rt: Runtime, formato: string, args: number[]): string {
    let saida = '';
    let ai = 0;
    const proximo = (): number => {
        if (ai >= args.length) rt.falha('printf: faltou argumento para o formato (mais % do que valores).', 'execucao');
        return args[ai++];
    };
    for (let i = 0; i < formato.length; i++) {
        const c = formato[i];
        if (c !== '%') {
            saida += c;
            continue;
        }
        i++;
        if (formato[i] === '%') {
            saida += '%';
            continue;
        }
        let flags = '';
        while ('-+ #0'.includes(formato[i] ?? 'x')) flags += formato[i++];
        let largura = '';
        if (formato[i] === '*') {
            largura = String(proximo());
            i++;
        } else {
            while (/[0-9]/.test(formato[i] ?? '')) largura += formato[i++];
        }
        let precisao: number | null = null;
        if (formato[i] === '.') {
            i++;
            let p = '';
            if (formato[i] === '*') {
                p = String(proximo());
                i++;
            } else {
                while (/[0-9]/.test(formato[i] ?? '')) p += formato[i++];
            }
            precisao = p === '' ? 0 : parseInt(p, 10);
        }
        let longo = 0;
        let curto = 0;
        while ('hlLzjt'.includes(formato[i] ?? 'x')) {
            if (formato[i] === 'l' || formato[i] === 'L' || formato[i] === 'z' || formato[i] === 'j' || formato[i] === 't') longo++;
            if (formato[i] === 'h') curto++;
            i++;
        }
        const conv = formato[i];
        let corpo: string;
        switch (conv) {
            case 'd':
            case 'i': {
                let v = proximo();
                if (longo < 2) v = v | 0;
                if (curto === 1) v = (v << 16) >> 16;
                if (curto >= 2) v = (v << 24) >> 24;
                let s = String(Math.abs(v));
                if (precisao !== null) s = s.padStart(precisao, '0');
                corpo = (v < 0 ? '-' : flags.includes('+') ? '+' : flags.includes(' ') ? ' ' : '') + s;
                break;
            }
            case 'u':
            case 'x':
            case 'X':
            case 'o': {
                let v = proximo();
                if (longo < 2) v = v >>> 0;
                else if (v < 0) v = Number(BigInt.asUintN(64, BigInt(Math.trunc(v))));
                let s = v.toString(conv === 'u' ? 10 : conv === 'o' ? 8 : 16);
                if (conv === 'X') s = s.toUpperCase();
                if (precisao !== null) s = s.padStart(precisao, '0');
                if (flags.includes('#') && v !== 0) s = (conv === 'x' ? '0x' : conv === 'X' ? '0X' : conv === 'o' ? '0' : '') + s;
                corpo = s;
                break;
            }
            case 'c':
                corpo = String.fromCharCode(proximo() & 255);
                break;
            case 's': {
                const p = proximo();
                let s = p === 0 ? '(null)' : rt.lerString(p);
                if (precisao !== null) s = s.slice(0, precisao);
                corpo = s;
                break;
            }
            case 'p': {
                const v = proximo();
                corpo = v === 0 ? '(nil)' : '0x' + (v >>> 0).toString(16);
                break;
            }
            case 'f':
            case 'F': {
                const v = proximo();
                corpo = (v < 0 || Object.is(v, -0) ? '-' : flags.includes('+') ? '+' : '') + Math.abs(v).toFixed(precisao ?? 6);
                break;
            }
            case 'e':
            case 'E': {
                const v = proximo();
                const s = v.toExponential(precisao ?? 6).replace(/e([+-])(\d)$/, 'e$10$2');
                corpo = conv === 'E' ? s.toUpperCase() : s;
                break;
            }
            case 'g':
            case 'G': {
                const v = proximo();
                const p = precisao === null ? 6 : precisao === 0 ? 1 : precisao;
                let s = v === 0 ? '0' : String(Number(v.toPrecision(p)));
                if (/e/.test(s)) s = s.replace(/e([+-])(\d)$/, 'e$10$2');
                corpo = s;
                break;
            }
            default:
                rt.falha(`printf: formato '%${conv ?? ''}' não é suportado.`, 'execucao');
        }
        const larg = largura === '' ? 0 : parseInt(largura, 10);
        const esq = flags.includes('-') || larg < 0;
        const w = Math.abs(larg);
        if (corpo.length < w) {
            if (esq) corpo = corpo.padEnd(w, ' ');
            else if (flags.includes('0') && 'diuxXofFeEgG'.includes(conv) && !(precisao !== null && 'diuxXo'.includes(conv))) {
                const sinal = /^[+\- ]/.test(corpo) ? corpo[0] : '';
                const pref = /^[+\- ]?0[xX]/.test(corpo) ? corpo.slice(sinal.length, sinal.length + 2) : '';
                const resto = corpo.slice(sinal.length + pref.length);
                corpo = sinal + pref + resto.padStart(w - sinal.length - pref.length, '0');
            } else corpo = corpo.padStart(w, ' ');
        }
        saida += corpo;
    }
    return saida;
}

function ehEspaco(c: number): boolean {
    return c === 32 || (c >= 9 && c <= 13);
}

export function criarBuiltins(): Record<string, Builtin> {
    const b: Record<string, Builtin> = {};
    const def = (nome: string, ret: Tipo, params: Tipo[], impl: Builtin['impl'], variadica = false) => {
        b[nome] = { ret, params, impl, variadica };
    };

    // ----- stdio -----
    def('printf', INT, [PCHAR], (rt, f: number, extras: number[]) => {
        const s = formatar(rt, rt.lerString(f), extras);
        rt.escrever(s);
        return s.length;
    }, true);
    def('fprintf', INT, [PVOID, PCHAR], (rt, fluxo: number, f: number, extras: number[]) => {
        const s = formatar(rt, rt.lerString(f), extras);
        if (fluxo !== 2) rt.escrever(s);
        return s.length;
    }, true);
    def('sprintf', INT, [PCHAR, PCHAR], (rt, dest: number, f: number, extras: number[]) => {
        const s = formatar(rt, rt.lerString(f), extras);
        rt.escreverString(dest, s);
        return s.length;
    }, true);
    def('snprintf', INT, [PCHAR, UINT, PCHAR], (rt, dest: number, n: number, f: number, extras: number[]) => {
        const s = formatar(rt, rt.lerString(f), extras);
        if (n > 0) rt.escreverString(dest, s.slice(0, n - 1));
        return s.length;
    }, true);
    def('puts', INT, [PCHAR], (rt, p: number) => {
        rt.escrever(rt.lerString(p) + '\n');
        return 1;
    });
    def('fputs', INT, [PCHAR, PVOID], (rt, p: number, fluxo: number) => {
        const s = rt.lerString(p);
        if (fluxo !== 2) rt.escrever(s);
        return 1;
    });
    def('putchar', INT, [INT], (rt, c: number) => {
        rt.escrever(String.fromCharCode(c & 255));
        return c & 255;
    });
    def('putc', INT, [INT, PVOID], (rt, c: number, fluxo: number) => {
        if (fluxo !== 2) rt.escrever(String.fromCharCode(c & 255));
        return c & 255;
    });
    def('fputc', INT, [INT, PVOID], (rt, c: number, fluxo: number) => {
        if (fluxo !== 2) rt.escrever(String.fromCharCode(c & 255));
        return c & 255;
    });
    def('getchar', INT, [], () => -1);
    def('fflush', INT, [PVOID], () => 0);

    // ----- stdlib -----
    def('malloc', PVOID, [UINT], (rt, n: number) => rt.malloc(n));
    def('calloc', PVOID, [UINT, UINT], (rt, n: number, m: number) => rt.calloc(n, m));
    def('realloc', PVOID, [PVOID, UINT], (rt, p: number, n: number) => rt.realloc(p, n));
    def('free', VOID, [PVOID], (rt, p: number) => rt.free(p));
    def('abs', INT, [INT], (_rt, v: number) => Math.abs(v) | 0);
    def('labs', INT, [INT], (_rt, v: number) => Math.abs(v) | 0);
    // Lê só o começo do texto que é número (como o atoi de verdade): ler a string inteira a cada chamada deixava o
    // `while (*p) atoi(p)` sobre cem mil números quadrático (38 s no Node 22; o CI estourava os 60 s do teste).
    const atoi = (rt: Runtime, p: number): number => {
        let i = p;
        while (ehEspaco(rt.LU8(i))) i++;
        let neg = false;
        const c0 = rt.LU8(i);
        if (c0 === 43 || c0 === 45) {
            neg = c0 === 45;
            i++;
        }
        let digitos = '';
        for (let c = rt.LU8(i); c >= 48 && c <= 57; c = rt.LU8(++i)) digitos += String.fromCharCode(c);
        return digitos === '' ? 0 : Number(`${neg ? '-' : ''}${digitos}`) | 0;
    };
    def('atoi', INT, [PCHAR], atoi);
    def('atol', INT, [PCHAR], atoi);
    const strtol = (rt: Runtime, p: number, fimPtr: number, base: number, semSinal: boolean): number => {
        let i = p;
        while (ehEspaco(rt.LU8(i))) i++;
        let neg = false;
        const c0 = rt.LU8(i);
        if (c0 === 43 || c0 === 45) {
            neg = c0 === 45;
            i++;
        }
        if ((base === 0 || base === 16) && rt.LU8(i) === 48 && (rt.LU8(i + 1) | 32) === 120) {
            i += 2;
            base = 16;
        } else if (base === 0) base = rt.LU8(i) === 48 ? 8 : 10;
        const ini = i;
        let v = 0;
        let estourou = false;
        for (;;) {
            const c = rt.LU8(i);
            let d: number;
            if (c >= 48 && c <= 57) d = c - 48;
            else if ((c | 32) >= 97 && (c | 32) <= 122) d = (c | 32) - 87;
            else break;
            if (d >= base) break;
            v = v * base + d;
            if (v > 1e15) estourou = true;
            i++;
        }
        if (i === ini) {
            if (fimPtr !== 0) rt.S32(fimPtr, p);
            return 0;
        }
        if (fimPtr !== 0) rt.S32(fimPtr, i);
        if (neg) v = -v;
        if (semSinal) return estourou || v > 4294967295 ? -1 : v >>> 0;
        if (estourou || v > 2147483647) return 2147483647;
        if (v < -2147483648) return -2147483648;
        return v | 0;
    };
    def('strtol', INT, [PCHAR, ptr(PCHAR), INT], (rt, p: number, fim: number, base: number) => strtol(rt, p, fim, base, false));
    def('strtoul', UINT, [PCHAR, ptr(PCHAR), INT], (rt, p: number, fim: number, base: number) => strtol(rt, p, fim, base, true));
    def('exit', VOID, [INT], (_rt, c: number) => {
        throw new SaidaC(c);
    });
    def('abort', VOID, [], (rt) => rt.falha('abort() foi chamado: o programa se encerrou de propósito.', 'execucao'));
    def('rand', INT, [], (rt) => rt.proximoAleatorio());
    def('srand', VOID, [UINT], (rt, s: number) => rt.semear(s));
    def('assert', VOID, [INT], (rt, v: number) => {
        if (!v) rt.falha('Falhou um assert() do programa.', 'execucao');
    });
    def('qsort', VOID, [PVOID, UINT, UINT, PVOID], (rt, base: number, n: number, tam: number, cmp: number) => {
        if (n < 2 || tam === 0) return;
        const f = rt.chamarPonteiro(cmp);
        const copia = new Uint8Array(n * tam);
        for (let i = 0; i < n * tam; i++) copia[i] = rt.LU8(base + i);
        const a = rt.reservarDoTeste(tam);
        const c = rt.reservarDoTeste(tam);
        const ordem = Array.from({ length: n }, (_, i) => i);
        ordem.sort((x, y) => {
            rt.U8.set(copia.subarray(x * tam, x * tam + tam), a);
            rt.U8.set(copia.subarray(y * tam, y * tam + tam), c);
            return f(a, c);
        });
        for (let i = 0; i < n; i++) {
            const o = ordem[i];
            for (let k = 0; k < tam; k++) rt.S8(base + i * tam + k, copia[o * tam + k]);
        }
    });
    def('bsearch', PVOID, [PVOID, PVOID, UINT, UINT, PVOID], (rt, chave: number, base: number, n: number, tam: number, cmp: number) => {
        const f = rt.chamarPonteiro(cmp);
        let lo = 0;
        let hi = n - 1;
        while (lo <= hi) {
            const mid = (lo + hi) >> 1;
            const r = f(chave, base + mid * tam);
            if (r === 0) return base + mid * tam;
            if (r < 0) hi = mid - 1;
            else lo = mid + 1;
        }
        return 0;
    });

    // ----- string -----
    def('strlen', UINT, [PCHAR], (rt, p: number) => {
        let n = 0;
        while (rt.LU8(p + n) !== 0) n++;
        return n;
    });
    def('strcmp', INT, [PCHAR, PCHAR], (rt, a: number, c: number) => {
        for (let i = 0; ; i++) {
            const x = rt.LU8(a + i);
            const y = rt.LU8(c + i);
            if (x !== y) return x < y ? -1 : 1;
            if (x === 0) return 0;
        }
    });
    def('strncmp', INT, [PCHAR, PCHAR, UINT], (rt, a: number, c: number, n: number) => {
        for (let i = 0; i < n; i++) {
            const x = rt.LU8(a + i);
            const y = rt.LU8(c + i);
            if (x !== y) return x < y ? -1 : 1;
            if (x === 0) return 0;
        }
        return 0;
    });
    def('strcpy', PCHAR, [PCHAR, PCHAR], (rt, d: number, s: number) => {
        let i = 0;
        for (;;) {
            const c = rt.LU8(s + i);
            rt.S8(d + i, c);
            if (c === 0) return d;
            i++;
        }
    });
    def('strncpy', PCHAR, [PCHAR, PCHAR, UINT], (rt, d: number, s: number, n: number) => {
        let fim = false;
        for (let i = 0; i < n; i++) {
            const c = fim ? 0 : rt.LU8(s + i);
            if (c === 0) fim = true;
            rt.S8(d + i, c);
        }
        return d;
    });
    def('strcat', PCHAR, [PCHAR, PCHAR], (rt, d: number, s: number) => {
        let n = 0;
        while (rt.LU8(d + n) !== 0) n++;
        let i = 0;
        for (;;) {
            const c = rt.LU8(s + i);
            rt.S8(d + n + i, c);
            if (c === 0) return d;
            i++;
        }
    });
    def('strncat', PCHAR, [PCHAR, PCHAR, UINT], (rt, d: number, s: number, max: number) => {
        let n = 0;
        while (rt.LU8(d + n) !== 0) n++;
        let i = 0;
        for (; i < max; i++) {
            const c = rt.LU8(s + i);
            if (c === 0) break;
            rt.S8(d + n + i, c);
        }
        rt.S8(d + n + i, 0);
        return d;
    });
    def('strchr', PCHAR, [PCHAR, INT], (rt, s: number, c: number) => {
        for (let i = 0; ; i++) {
            const x = rt.LU8(s + i);
            if (x === (c & 255)) return s + i;
            if (x === 0) return 0;
        }
    });
    def('strrchr', PCHAR, [PCHAR, INT], (rt, s: number, c: number) => {
        let r = 0;
        for (let i = 0; ; i++) {
            const x = rt.LU8(s + i);
            if (x === (c & 255)) r = s + i;
            if (x === 0) return r;
        }
    });
    def('strstr', PCHAR, [PCHAR, PCHAR], (rt, h: number, n: number) => {
        const nn = rt.lerString(n);
        const hh = rt.lerString(h);
        const i = hh.indexOf(nn);
        if (i < 0) return 0;
        return h + new TextEncoder().encode(hh.slice(0, i)).length;
    });
    def('strdup', PCHAR, [PCHAR], (rt, s: number) => {
        let n = 0;
        while (rt.LU8(s + n) !== 0) n++;
        const novo = rt.malloc(n + 1);
        if (novo === 0) return 0;
        for (let i = 0; i <= n; i++) rt.S8(novo + i, rt.LU8(s + i));
        return novo;
    });
    def('memcpy', PVOID, [PVOID, PVOID, UINT], (rt, d: number, s: number, n: number) => {
        if (n === 0) return d;
        rt.LU8(s);
        rt.LU8(s + n - 1);
        rt.S8(d, rt.U8[d]);
        rt.S8(d + n - 1, rt.U8[d + n - 1]);
        rt.U8.copyWithin(d, s, s + n);
        return d;
    });
    b.memmove = { ...b.memcpy };
    def('memset', PVOID, [PVOID, INT, UINT], (rt, d: number, v: number, n: number) => {
        if (n === 0) return d;
        rt.S8(d, v);
        rt.S8(d + n - 1, v);
        rt.U8.fill(v & 255, d, d + n);
        return d;
    });
    def('memcmp', INT, [PVOID, PVOID, UINT], (rt, a: number, c: number, n: number) => {
        for (let i = 0; i < n; i++) {
            const x = rt.LU8(a + i);
            const y = rt.LU8(c + i);
            if (x !== y) return x < y ? -1 : 1;
        }
        return 0;
    });

    // ----- ctype -----
    const ct = (nome: string, f: (c: number) => boolean) => def(nome, INT, [INT], (_rt, c: number) => (c >= 0 && c < 256 && f(c) ? 1 : 0));
    ct('isspace', ehEspaco);
    ct('isdigit', (c) => c >= 48 && c <= 57);
    ct('isalpha', (c) => (c | 32) >= 97 && (c | 32) <= 122);
    ct('isalnum', (c) => (c >= 48 && c <= 57) || ((c | 32) >= 97 && (c | 32) <= 122));
    ct('isupper', (c) => c >= 65 && c <= 90);
    ct('islower', (c) => c >= 97 && c <= 122);
    ct('isprint', (c) => c >= 32 && c < 127);
    ct('ispunct', (c) => c > 32 && c < 127 && !((c >= 48 && c <= 57) || ((c | 32) >= 97 && (c | 32) <= 122)));
    ct('isxdigit', (c) => (c >= 48 && c <= 57) || ((c | 32) >= 97 && (c | 32) <= 102));
    def('toupper', INT, [INT], (_rt, c: number) => (c >= 97 && c <= 122 ? c - 32 : c));
    def('tolower', INT, [INT], (_rt, c: number) => (c >= 65 && c <= 90 ? c + 32 : c));

    // ----- math -----
    const mat = (nome: string, f: (...x: number[]) => number, n = 1) => def(nome, DOUBLE, Array(n).fill(DOUBLE), (_rt, ...x: number[]) => f(...x));
    mat('sqrt', Math.sqrt);
    mat('fabs', Math.abs);
    mat('floor', Math.floor);
    mat('ceil', Math.ceil);
    mat('pow', Math.pow, 2);
    mat('sin', Math.sin);
    mat('cos', Math.cos);
    mat('exp', Math.exp);
    mat('log', Math.log);

    return b;
}
