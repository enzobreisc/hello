import { ErroDeCompilacao } from './erros';
import type { Token } from './lexer';
import { preprocessar } from './lexer';
import type { Campo, DefStruct, Tipo } from './tipos';
import { CHAR, DOUBLE, FLOAT, INT, LLONG, SHORT, UCHAR, UINT, ULLONG, USHORT, VOID, alinhamentoDe, array, ptr, tamanhoDe } from './tipos';

export type Expr =
    | { k: 'num'; v: number; tipo: Tipo; linha: number }
    | { k: 'str'; bytes: number[]; linha: number }
    | { k: 'id'; nome: string; linha: number }
    | { k: 'un'; op: string; e: Expr; linha: number }
    | { k: 'bin'; op: string; a: Expr; b: Expr; linha: number }
    | { k: 'asg'; op: string; a: Expr; b: Expr; linha: number }
    | { k: 'cond'; c: Expr; a: Expr; b: Expr; linha: number }
    | { k: 'call'; f: Expr; args: Expr[]; linha: number }
    | { k: 'idx'; a: Expr; i: Expr; linha: number }
    | { k: 'mem'; e: Expr; campo: string; seta: boolean; linha: number }
    | { k: 'cast'; tipo: Tipo; e: Expr; linha: number }
    | { k: 'sizeofT'; tipo: Tipo; linha: number }
    | { k: 'sizeofE'; e: Expr; linha: number }
    | { k: 'inc'; op: '++' | '--'; pre: boolean; e: Expr; linha: number }
    | { k: 'virgula'; a: Expr; b: Expr; linha: number }
    | { k: 'lista'; itens: Expr[]; linha: number };

export interface Declarador {
    nome: string;
    tipo: Tipo;
    init: Expr | null;
    linha: number;
    estatica: boolean;
}

export type Stmt =
    | { k: 'bloco'; itens: Stmt[]; linha: number }
    | { k: 'decl'; itens: Declarador[]; linha: number }
    | { k: 'expr'; e: Expr; linha: number }
    | { k: 'if'; c: Expr; a: Stmt; b: Stmt | null; linha: number }
    | { k: 'while'; c: Expr; corpo: Stmt; linha: number }
    | { k: 'do'; c: Expr; corpo: Stmt; linha: number }
    | { k: 'for'; init: Stmt | null; c: Expr | null; passo: Expr | null; corpo: Stmt; linha: number }
    | { k: 'return'; e: Expr | null; linha: number }
    | { k: 'break'; linha: number }
    | { k: 'continue'; linha: number }
    | { k: 'switch'; e: Expr; corpo: Stmt; linha: number }
    | { k: 'case'; e: Expr; linha: number }
    | { k: 'default'; linha: number }
    | { k: 'vazio'; linha: number };

export interface Funcao {
    nome: string;
    tipo: Extract<Tipo, { k: 'func' }>;
    params: Array<{ nome: string; tipo: Tipo }>;
    corpo: Stmt | null;
    linha: number;
    estatica: boolean;
}

export interface Programa {
    funcoes: Funcao[];
    globais: Declarador[];
    structs: Map<string, DefStruct>;
    constantesDeEnum: Map<string, number>;
}

interface DeclFeito {
    nome: string | null;
    tipo: Tipo;
    params: Array<{ nome: string; tipo: Tipo }> | null;
}

type Sufixo = { arr: Expr | null | 'vazio' } | { fn: Array<{ nome: string; tipo: Tipo }>; variadica: boolean };

const TIPOS_BASE = new Set(['void', 'char', 'short', 'int', 'long', 'float', 'double', 'signed', 'unsigned', 'struct', 'union', 'enum']);
const QUALIFICADORES = new Set(['const', 'volatile', 'register', 'auto', 'inline', 'restrict']);
const PROIBIDAS = new Set(['goto', 'asm', '_Bool', 'typeof']);

export function analisar(fonte: string): Programa {
    return new Parser(preprocessar(fonte)).programa();
}

class Parser {
    private p = 0;
    private readonly typedefs = new Map<string, Tipo>();
    private readonly structs = new Map<string, DefStruct>();
    private readonly constantes = new Map<string, number>();

    constructor(private readonly toks: Token[]) {
        for (const [nome, t] of [['size_t', UINT], ['ssize_t', INT], ['ptrdiff_t', INT], ['wchar_t', INT], ['time_t', INT], ['clock_t', INT], ['FILE', VOID], ['int8_t', CHAR], ['uint8_t', UCHAR], ['int16_t', SHORT], ['uint16_t', USHORT], ['int32_t', INT], ['uint32_t', UINT], ['int64_t', LLONG], ['uint64_t', ULLONG]] as const) {
            this.typedefs.set(nome, t);
        }
    }

    // ---------- utilitários ----------
    private get atual(): Token {
        return this.toks[this.p];
    }
    private olhar(n = 1): Token {
        return this.toks[Math.min(this.p + n, this.toks.length - 1)];
    }
    private ehOp(v: string, tk: Token = this.atual): boolean {
        return tk.t === 'op' && tk.v === v;
    }
    private ehId(v: string, tk: Token = this.atual): boolean {
        return tk.t === 'id' && tk.v === v;
    }
    private aceitar(v: string): boolean {
        if (this.ehOp(v)) {
            this.p++;
            return true;
        }
        return false;
    }
    private descrever(tk: Token): string {
        return tk.t === 'eof' ? 'o fim do arquivo' : `'${tk.t === 'str' ? '"..."' : tk.v}'`;
    }
    private falhar(msg: string, tk: Token = this.atual): never {
        throw new ErroDeCompilacao(msg, tk.linha);
    }
    private exigir(v: string, contexto = ''): Token {
        const tk = this.atual;
        if (!this.ehOp(v)) {
            // As mensagens citam o compilador (clang) entre parênteses: a ajuda do modo Fácil reconhece esses trechos.
            if (v === ';') {
                const antes = this.toks[this.p - 1] ?? tk;
                const ctx = contexto === 'return' ? 'after return statement' : contexto === 'decl' ? 'after declaration' : 'after expression';
                throw new ErroDeCompilacao(`falta um ';' antes de ${this.descrever(tk)} (expected ';' ${ctx})`, antes.linha);
            }
            this.falhar(`esperava '${v}' e encontrei ${this.descrever(tk)}`);
        }
        this.p++;
        return tk;
    }
    private identificador(): Token {
        const tk = this.atual;
        if (tk.t !== 'id' || PROIBIDAS.has(tk.v)) this.falhar(`esperava um nome e encontrei ${this.descrever(tk)}`);
        this.p++;
        return tk;
    }

    // ---------- tipos ----------
    private comecaTipo(tk: Token = this.atual): boolean {
        if (tk.t !== 'id') return false;
        return TIPOS_BASE.has(tk.v) || QUALIFICADORES.has(tk.v) || tk.v === 'static' || tk.v === 'extern' || tk.v === 'typedef' || this.typedefs.has(tk.v);
    }

    /** Especificadores de declaração: devolve o tipo base e se tinha `static`/`typedef`. */
    private especificadores(): { tipo: Tipo; estatica: boolean; typedef: boolean } {
        let estatica = false;
        let typedef = false;
        let sinal: 'signed' | 'unsigned' | null = null;
        let longos = 0;
        let base: string | null = null;
        let tipo: Tipo | null = null;
        let viuAlgo = false;
        for (;;) {
            const tk = this.atual;
            if (tk.t !== 'id') break;
            if (QUALIFICADORES.has(tk.v)) {
                this.p++;
            } else if (tk.v === 'static') {
                estatica = true;
                this.p++;
            } else if (tk.v === 'extern') {
                this.p++;
            } else if (tk.v === 'typedef') {
                typedef = true;
                this.p++;
            } else if (tk.v === 'signed' || tk.v === 'unsigned') {
                sinal = tk.v;
                viuAlgo = true;
                this.p++;
            } else if (tk.v === 'long') {
                longos++;
                viuAlgo = true;
                this.p++;
            } else if (tk.v === 'short' || tk.v === 'char' || tk.v === 'int' || tk.v === 'float' || tk.v === 'double' || tk.v === 'void') {
                base = tk.v;
                viuAlgo = true;
                this.p++;
            } else if (tk.v === 'struct' || tk.v === 'union') {
                tipo = this.estrutura();
                viuAlgo = true;
            } else if (tk.v === 'enum') {
                tipo = this.enumeracao();
                viuAlgo = true;
            } else if (this.typedefs.has(tk.v) && !viuAlgo) {
                tipo = this.typedefs.get(tk.v) as Tipo;
                viuAlgo = true;
                this.p++;
            } else {
                break;
            }
        }
        if (tipo) return { tipo, estatica, typedef };
        if (!viuAlgo) return { tipo: INT, estatica, typedef };
        const sem = sinal === 'unsigned';
        let t: Tipo;
        switch (base) {
            case 'void':
                t = VOID;
                break;
            case 'char':
                t = sem ? UCHAR : CHAR;
                break;
            case 'short':
                t = sem ? USHORT : SHORT;
                break;
            case 'float':
                t = FLOAT;
                break;
            case 'double':
                t = DOUBLE;
                break;
            default:
                if (base === 'int' || base === null) t = longos >= 2 ? (sem ? ULLONG : LLONG) : sem ? UINT : INT;
                else t = INT;
        }
        if (base === 'double' && longos > 0) t = DOUBLE;
        return { tipo: t, estatica, typedef };
    }

    private estrutura(): Tipo {
        const palavra = this.atual;
        this.p++;
        const uniao = palavra.v === 'union';
        let tag: string | null = null;
        if (this.atual.t === 'id') tag = this.identificador().v;
        const chave = tag === null ? null : `${uniao ? 'u' : 's'}:${tag}`;
        let def: DefStruct | undefined = chave ? this.structs.get(chave) : undefined;
        if (!def) {
            def = { tag, uniao, campos: [], tamanho: 0, alinhamento: 1, completo: false };
            if (chave) this.structs.set(chave, def);
        }
        if (this.ehOp('{')) {
            this.p++;
            if (def.completo) this.falhar(`'${palavra.v} ${tag}' já foi definida`);
            const campos: Campo[] = [];
            let deslocamento = 0;
            let alinh = 1;
            while (!this.ehOp('}')) {
                if (this.atual.t === 'eof') this.falhar(`faltou fechar o '{' de ${palavra.v} ${tag ?? ''}`);
                const esp = this.especificadores();
                do {
                    const d = this.declarador()(esp.tipo);
                    if (!d.nome) this.falhar('campo sem nome');
                    if (this.aceitar(':')) this.falhar('campos de bits não são suportados');
                    if (d.tipo.k === 'struct' && !d.tipo.def.completo) this.falhar(`o campo '${d.nome}' usa um tipo incompleto`);
                    const a = alinhamentoDe(d.tipo);
                    const tam = tamanhoDe(d.tipo);
                    if (uniao) {
                        campos.push({ nome: d.nome, tipo: d.tipo, deslocamento: 0 });
                        deslocamento = Math.max(deslocamento, tam);
                    } else {
                        deslocamento = Math.ceil(deslocamento / a) * a;
                        campos.push({ nome: d.nome, tipo: d.tipo, deslocamento });
                        deslocamento += tam;
                    }
                    alinh = Math.max(alinh, a);
                } while (this.aceitar(','));
                this.exigir(';', 'decl');
            }
            this.p++;
            def.campos = campos;
            def.alinhamento = alinh;
            def.tamanho = Math.ceil(deslocamento / alinh) * alinh;
            def.completo = true;
        } else if (tag === null) {
            this.falhar('struct sem nome e sem corpo');
        }
        return { k: 'struct', def };
    }

    private enumeracao(): Tipo {
        this.p++;
        if (this.atual.t === 'id') this.p++;
        if (this.aceitar('{')) {
            let valor = 0;
            while (!this.ehOp('}')) {
                const nome = this.identificador().v;
                if (this.aceitar('=')) valor = this.constante(this.condicional());
                this.constantes.set(nome, valor++);
                if (!this.aceitar(',')) break;
            }
            this.exigir('}');
        }
        return INT;
    }

    /** Declarador: devolve uma função que, dado o tipo base, monta o tipo final (e o nome). */
    private declarador(): (base: Tipo) => DeclFeito {
        let ponteiros = 0;
        while (this.ehOp('*')) {
            this.p++;
            ponteiros++;
            while (this.atual.t === 'id' && QUALIFICADORES.has(this.atual.v)) this.p++;
        }
        let interno: ((t: Tipo) => DeclFeito) | null = null;
        let nome: string | null = null;
        if (this.ehOp('(') && (this.ehOp('*', this.olhar()) || (this.ehOp('(', this.olhar())))) {
            this.p++;
            interno = this.declarador();
            this.exigir(')');
        } else if (this.atual.t === 'id' && !this.comecaTipo()) {
            nome = this.identificador().v;
        } else if (this.atual.t === 'id' && this.typedefs.has(this.atual.v) && this.olhar().t === 'op' && ![',', ')', ';', '[', '(', '='].includes(this.olhar().v)) {
            nome = this.identificador().v;
        }
        const sufixos: Sufixo[] = [];
        for (;;) {
            if (this.aceitar('[')) {
                if (this.aceitar(']')) sufixos.push({ arr: 'vazio' });
                else {
                    const e = this.condicional();
                    this.exigir(']');
                    sufixos.push({ arr: e });
                }
            } else if (this.ehOp('(')) {
                this.p++;
                const { params, variadica } = this.parametros();
                sufixos.push({ fn: params, variadica });
            } else break;
        }
        return (base) => {
            let t = base;
            for (let i = 0; i < ponteiros; i++) t = ptr(t);
            let paramsDaFuncao: Array<{ nome: string; tipo: Tipo }> | null = null;
            for (let i = sufixos.length - 1; i >= 0; i--) {
                const s = sufixos[i];
                if ('arr' in s) {
                    const n = s.arr === 'vazio' || s.arr === null ? null : this.constante(s.arr);
                    t = array(t, n);
                } else {
                    if (i === 0) paramsDaFuncao = s.fn;
                    t = { k: 'func', ret: t, params: s.fn.map((x) => x.tipo), variadica: s.variadica };
                }
            }
            if (interno) return interno(t);
            return { nome, tipo: t, params: paramsDaFuncao };
        };
    }

    private parametros(): { params: Array<{ nome: string; tipo: Tipo }>; variadica: boolean } {
        const params: Array<{ nome: string; tipo: Tipo }> = [];
        let variadica = false;
        if (this.aceitar(')')) return { params, variadica };
        if (this.ehId('void') && this.ehOp(')', this.olhar())) {
            this.p += 2;
            return { params, variadica };
        }
        for (;;) {
            if (this.aceitar('...')) {
                variadica = true;
                break;
            }
            const esp = this.especificadores();
            const d = this.declarador()(esp.tipo);
            let tipo = d.tipo;
            if (tipo.k === 'array') tipo = ptr(tipo.de);
            else if (tipo.k === 'func') tipo = ptr(tipo);
            params.push({ nome: d.nome ?? '', tipo });
            if (!this.aceitar(',')) break;
        }
        this.exigir(')');
        return { params, variadica };
    }

    private nomeDeTipo(): Tipo {
        const esp = this.especificadores();
        return this.declarador()(esp.tipo).tipo;
    }

    // ---------- programa ----------
    programa(): Programa {
        const funcoes: Funcao[] = [];
        const globais: Declarador[] = [];
        while (this.atual.t !== 'eof') {
            if (this.aceitar(';')) continue;
            const linha = this.atual.linha;
            if (!this.comecaTipo() && this.atual.t === 'id' && !PROIBIDAS.has(this.atual.v)) {
                // C89: sem tipo, o nome é uma função que devolve int.
                if (!(this.ehOp('(', this.olhar()))) {
                    this.falhar(`'${this.atual.v}' não é um tipo conhecido`);
                }
            } else if (!this.comecaTipo()) {
                this.falhar(`esperava uma declaração e encontrei ${this.descrever(this.atual)}`);
            }
            const esp = this.especificadores();
            if (this.aceitar(';')) continue;
            for (;;) {
                const d = this.declarador()(esp.tipo);
                if (!d.nome) this.falhar('declaração sem nome');
                if (esp.typedef) {
                    this.typedefs.set(d.nome, d.tipo);
                } else if (d.tipo.k === 'func') {
                    if (this.ehOp('{')) {
                        const params = d.params ?? [];
                        const corpo = this.bloco();
                        funcoes.push({ nome: d.nome, tipo: d.tipo, params, corpo, linha, estatica: esp.estatica });
                        break;
                    }
                    funcoes.push({ nome: d.nome, tipo: d.tipo, params: d.params ?? [], corpo: null, linha, estatica: esp.estatica });
                } else {
                    let init: Expr | null = null;
                    if (this.aceitar('=')) init = this.inicializador();
                    globais.push({ nome: d.nome, tipo: d.tipo, init, linha, estatica: esp.estatica });
                }
                if (this.aceitar(',')) continue;
                this.exigir(';', 'decl');
                break;
            }
        }
        return { funcoes, globais, structs: this.structs, constantesDeEnum: this.constantes };
    }

    private inicializador(): Expr {
        if (this.ehOp('{')) {
            const linha = this.atual.linha;
            this.p++;
            const itens: Expr[] = [];
            while (!this.ehOp('}')) {
                itens.push(this.inicializador());
                if (!this.aceitar(',')) break;
            }
            this.exigir('}');
            return { k: 'lista', itens, linha };
        }
        return this.atribuicao();
    }

    // ---------- comandos ----------
    private bloco(): Stmt {
        const linha = this.exigir('{').linha;
        const itens: Stmt[] = [];
        while (!this.ehOp('}')) {
            if (this.atual.t === 'eof') this.falhar("faltou fechar o '{' (chegou ao fim do arquivo)");
            itens.push(this.comando());
        }
        this.p++;
        return { k: 'bloco', itens, linha };
    }

    private declaracaoLocal(): Stmt {
        const linha = this.atual.linha;
        const esp = this.especificadores();
        const itens: Declarador[] = [];
        if (!this.ehOp(';')) {
            for (;;) {
                const d = this.declarador()(esp.tipo);
                if (!d.nome) this.falhar('declaração sem nome');
                if (esp.typedef) this.typedefs.set(d.nome, d.tipo);
                else {
                    let init: Expr | null = null;
                    if (this.aceitar('=')) init = this.inicializador();
                    itens.push({ nome: d.nome, tipo: d.tipo, init, linha, estatica: esp.estatica });
                }
                if (!this.aceitar(',')) break;
            }
        }
        this.exigir(';', 'decl');
        return { k: 'decl', itens, linha };
    }

    private comando(): Stmt {
        const tk = this.atual;
        const linha = tk.linha;
        if (tk.t === 'op') {
            if (tk.v === '{') return this.bloco();
            if (tk.v === ';') {
                this.p++;
                return { k: 'vazio', linha };
            }
        }
        if (tk.t === 'id') {
            if (PROIBIDAS.has(tk.v)) this.falhar(`'${tk.v}' não é suportado neste jogo`);
            if (this.comecaTipo() && !(this.typedefs.has(tk.v) && this.ehOp(':', this.olhar()))) return this.declaracaoLocal();
            switch (tk.v) {
                case 'if': {
                    this.p++;
                    this.exigir('(');
                    const c = this.expressao();
                    this.exigir(')');
                    const a = this.comando();
                    let b: Stmt | null = null;
                    if (this.ehId('else')) {
                        this.p++;
                        b = this.comando();
                    }
                    return { k: 'if', c, a, b, linha };
                }
                case 'while': {
                    this.p++;
                    this.exigir('(');
                    const c = this.expressao();
                    this.exigir(')');
                    return { k: 'while', c, corpo: this.comando(), linha };
                }
                case 'do': {
                    this.p++;
                    const corpo = this.comando();
                    if (!this.ehId('while')) this.falhar(`esperava 'while' depois do corpo do 'do'`);
                    this.p++;
                    this.exigir('(');
                    const c = this.expressao();
                    this.exigir(')');
                    this.exigir(';');
                    return { k: 'do', c, corpo, linha };
                }
                case 'for': {
                    this.p++;
                    this.exigir('(');
                    let init: Stmt | null = null;
                    if (this.ehOp(';')) this.p++;
                    else if (this.comecaTipo()) init = this.declaracaoLocal();
                    else {
                        const e = this.expressao();
                        this.exigir(';');
                        init = { k: 'expr', e, linha };
                    }
                    const c = this.ehOp(';') ? null : this.expressao();
                    this.exigir(';');
                    const passo = this.ehOp(')') ? null : this.expressao();
                    this.exigir(')');
                    return { k: 'for', init, c, passo, corpo: this.comando(), linha };
                }
                case 'return': {
                    this.p++;
                    const e = this.ehOp(';') ? null : this.expressao();
                    this.exigir(';', 'return');
                    return { k: 'return', e, linha };
                }
                case 'break':
                    this.p++;
                    this.exigir(';');
                    return { k: 'break', linha };
                case 'continue':
                    this.p++;
                    this.exigir(';');
                    return { k: 'continue', linha };
                case 'switch': {
                    this.p++;
                    this.exigir('(');
                    const e = this.expressao();
                    this.exigir(')');
                    return { k: 'switch', e, corpo: this.comando(), linha };
                }
                case 'case': {
                    this.p++;
                    const e = this.condicional();
                    this.exigir(':');
                    return { k: 'case', e, linha };
                }
                case 'default':
                    this.p++;
                    this.exigir(':');
                    return { k: 'default', linha };
                case 'else':
                    this.falhar("'else' sem um 'if' antes");
            }
        }
        const e = this.expressao();
        this.exigir(';');
        return { k: 'expr', e, linha };
    }

    // ---------- expressões ----------
    expressao(): Expr {
        let e = this.atribuicao();
        while (this.ehOp(',')) {
            const linha = this.atual.linha;
            this.p++;
            e = { k: 'virgula', a: e, b: this.atribuicao(), linha };
        }
        return e;
    }

    private atribuicao(): Expr {
        const e = this.condicional();
        const tk = this.atual;
        if (tk.t === 'op' && ['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='].includes(tk.v)) {
            this.p++;
            return { k: 'asg', op: tk.v, a: e, b: this.atribuicao(), linha: tk.linha };
        }
        return e;
    }

    private condicional(): Expr {
        const c = this.binaria(0);
        if (this.ehOp('?')) {
            const linha = this.atual.linha;
            this.p++;
            const a = this.expressao();
            this.exigir(':');
            const b = this.condicional();
            return { k: 'cond', c, a, b, linha };
        }
        return c;
    }

    private static readonly PRECEDENCIA: Record<string, number> = {
        '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10,
    };

    private binaria(minimo: number): Expr {
        let a = this.cast();
        for (;;) {
            const tk = this.atual;
            const prec = tk.t === 'op' ? Parser.PRECEDENCIA[tk.v] : undefined;
            if (prec === undefined || prec <= minimo) return a;
            this.p++;
            const b = this.binaria(prec);
            a = { k: 'bin', op: tk.v, a, b, linha: tk.linha };
        }
    }

    private unaria(): Expr {
        const tk = this.atual;
        if (tk.t === 'op') {
            if (tk.v === '++' || tk.v === '--') {
                this.p++;
                return { k: 'inc', op: tk.v, pre: true, e: this.unaria(), linha: tk.linha };
            }
            if (['-', '+', '!', '~', '*', '&'].includes(tk.v)) {
                this.p++;
                return { k: 'un', op: tk.v, e: this.cast(), linha: tk.linha };
            }
        }
        if (this.ehId('sizeof')) {
            this.p++;
            if (this.ehOp('(') && this.comecaTipo(this.olhar())) {
                this.p++;
                const tipo = this.nomeDeTipo();
                this.exigir(')');
                return { k: 'sizeofT', tipo, linha: tk.linha };
            }
            return { k: 'sizeofE', e: this.unaria(), linha: tk.linha };
        }
        return this.posfixa();
    }

    private cast(): Expr {
        if (this.ehOp('(') && this.comecaTipo(this.olhar())) {
            const linha = this.atual.linha;
            this.p++;
            const tipo = this.nomeDeTipo();
            this.exigir(')');
            if (this.ehOp('{')) this.falhar('literais compostos (C99) não são suportados');
            return { k: 'cast', tipo, e: this.cast(), linha };
        }
        return this.unaria();
    }

    private posfixa(): Expr {
        let e = this.primaria();
        for (;;) {
            const tk = this.atual;
            if (tk.t !== 'op') return e;
            if (tk.v === '[') {
                this.p++;
                const i = this.expressao();
                this.exigir(']');
                e = { k: 'idx', a: e, i, linha: tk.linha };
            } else if (tk.v === '(') {
                this.p++;
                const args: Expr[] = [];
                if (!this.ehOp(')')) {
                    do args.push(this.atribuicao());
                    while (this.aceitar(','));
                }
                this.exigir(')');
                e = { k: 'call', f: e, args, linha: tk.linha };
            } else if (tk.v === '.' || tk.v === '->') {
                this.p++;
                const campo = this.identificador().v;
                e = { k: 'mem', e, campo, seta: tk.v === '->', linha: tk.linha };
            } else if (tk.v === '++' || tk.v === '--') {
                this.p++;
                e = { k: 'inc', op: tk.v, pre: false, e, linha: tk.linha };
            } else return e;
        }
    }

    private primaria(): Expr {
        const tk = this.atual;
        switch (tk.t) {
            case 'num': {
                this.p++;
                const sem = tk.sufixo.includes('u');
                const longo = (tk.sufixo.match(/l/g) ?? []).length;
                let tipo: Tipo = INT;
                if (longo >= 2 || tk.n > 4294967295) tipo = sem ? ULLONG : LLONG;
                else if (sem || tk.n > 2147483647) tipo = UINT;
                return { k: 'num', v: tk.n, tipo, linha: tk.linha };
            }
            case 'flt':
                this.p++;
                return { k: 'num', v: tk.n, tipo: tk.sufixo.includes('f') ? FLOAT : DOUBLE, linha: tk.linha };
            case 'chr':
                this.p++;
                return { k: 'num', v: tk.n, tipo: INT, linha: tk.linha };
            case 'str': {
                const bytes: number[] = [];
                while (this.atual.t === 'str') {
                    if (this.atual.v !== '') bytes.push(...this.atual.v.split(',').map(Number));
                    this.p++;
                }
                return { k: 'str', bytes, linha: tk.linha };
            }
            case 'id': {
                if (PROIBIDAS.has(tk.v)) this.falhar(`'${tk.v}' não é suportado neste jogo`);
                this.p++;
                return { k: 'id', nome: tk.v, linha: tk.linha };
            }
            case 'op':
                if (tk.v === '(') {
                    this.p++;
                    const e = this.expressao();
                    this.exigir(')');
                    return e;
                }
        }
        this.falhar(`não esperava ${this.descrever(tk)} aqui`);
    }

    /** Avalia uma expressão constante inteira (tamanho de vetor, valor de enum, case). */
    constante(e: Expr): number {
        return avaliarConstante(e, this.constantes);
    }
}

/** Avalia uma expressão constante inteira (tamanho de vetor, valor de enum, case). */
export function avaliarConstante(e: Expr, constantes: Map<string, number>): number {
    const constante = (x: Expr) => avaliarConstante(x, constantes);
    switch (e.k) {
        case 'num':
            return e.v;
        case 'id': {
            const v = constantes.get(e.nome);
            if (v === undefined) throw new ErroDeCompilacao(`'${e.nome}' não é uma constante`, e.linha);
            return v;
        }
        case 'sizeofT':
            return tamanhoDe(e.tipo);
        case 'cast':
            return constante(e.e);
        case 'un': {
            const v = constante(e.e);
            return e.op === '-' ? -v : e.op === '~' ? ~v : e.op === '!' ? (v ? 0 : 1) : v;
        }
        case 'cond':
            return constante(e.c) ? constante(e.a) : constante(e.b);
        case 'bin': {
            const a = constante(e.a);
            const b = constante(e.b);
            switch (e.op) {
                case '+': return a + b;
                case '-': return a - b;
                case '*': return a * b;
                case '/': return b === 0 ? 0 : Math.trunc(a / b);
                case '%': return b === 0 ? 0 : a % b;
                case '<<': return a << b;
                case '>>': return a >> b;
                case '&': return a & b;
                case '|': return a | b;
                case '^': return a ^ b;
                case '<': return a < b ? 1 : 0;
                case '>': return a > b ? 1 : 0;
                case '<=': return a <= b ? 1 : 0;
                case '>=': return a >= b ? 1 : 0;
                case '==': return a === b ? 1 : 0;
                case '!=': return a !== b ? 1 : 0;
                case '&&': return a && b ? 1 : 0;
                case '||': return a || b ? 1 : 0;
            }
        }
    }
    throw new ErroDeCompilacao('esperava uma constante', e.linha);
}
