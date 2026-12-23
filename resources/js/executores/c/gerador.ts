import { ErroDeCompilacao } from './erros';
import type { Builtin } from './libc';
import type { Declarador, Expr, Funcao, Programa, Stmt } from './parser';
import { avaliarConstante } from './parser';
import type { Runtime } from './runtime';
import { BASE_FUNCOES } from './runtime';
import type { Tipo } from './tipos';
import { CHAR, DOUBLE, FLOAT, INT, LLONG, UINT, VOID, decair, ehAritmetico, ehEscalar, mesmoTipo, nomeDoTipo, ptr, tamanhoDe } from './tipos';

type Simbolo =
    | { s: 'reg'; js: string; t: Tipo }
    | { s: 'mem'; off: number; t: Tipo }
    | { s: 'glob'; addr: number; t: Tipo }
    | { s: 'func'; nome: string; t: Extract<Tipo, { k: 'func' }>; idx: number; builtin: Builtin | null }
    | { s: 'enum'; v: number };

interface Val {
    c: string;
    /** Forma booleana (JS) de comparações e lógicos, para `if` e laços não passarem por 0/1. */
    b?: string;
    t: Tipo;
    lv?: { tipo: 'reg'; js: string } | { tipo: 'mem'; addr: string };
    /** Constante inteira conhecida na compilação. */
    k?: number;
}

export interface Modulo {
    funcoes: Map<string, (...a: number[]) => number>;
    iniciarGlobais: () => void;
    enderecoDeFuncao: (nome: string) => number | null;
    tiposDasFuncoes: Map<string, Extract<Tipo, { k: 'func' }>>;
}

const erro = (msg: string, linha: number): never => {
    throw new ErroDeCompilacao(msg, linha);
};

function ehNuloConst(v: Val): boolean {
    return v.k === 0;
}

function tipoComum(a: Tipo, b: Tipo): Tipo {
    if (a.k === 'float' || b.k === 'float') {
        if (a.k === 'float' && b.k === 'float') return a.bytes === 4 && b.bytes === 4 ? FLOAT : DOUBLE;
        return DOUBLE;
    }
    const pa = a.k === 'int' && a.bytes < 4 ? INT : a;
    const pb = b.k === 'int' && b.bytes < 4 ? INT : b;
    if (pa.k === 'int' && pb.k === 'int') {
        if (pa.bytes === 8 || pb.bytes === 8) {
            const sem = (pa.bytes === 8 && !pa.sinal) || (pb.bytes === 8 && !pb.sinal);
            return sem ? { k: 'int', bytes: 8, sinal: false } : LLONG;
        }
        if (!pa.sinal || !pb.sinal) return UINT;
    }
    return INT;
}

/** Converte o código de um valor de um tipo para outro (truncando como o C faz). */
function cv(code: string, de: Tipo, para: Tipo): string {
    de = decair(de);
    para = decair(para);
    if (para.k === 'int') {
        if (de.k === 'float') {
            if (para.bytes === 8) return `Math.trunc(${code})`;
            return narrow(`(${code})|0`, para);
        }
        if (para.bytes === 8) return code;
        if (de.k === 'int') {
            if (de.bytes === para.bytes && de.sinal === para.sinal) return code;
            if (de.bytes < para.bytes && (de.sinal === para.sinal || !de.sinal)) return code;
        }
        return narrow(code, para);
    }
    if (para.k === 'float') {
        return para.bytes === 4 && !(de.k === 'float' && de.bytes === 4) ? `Math.fround(${code})` : code;
    }
    if (para.k === 'ptr') return de.k === 'ptr' ? code : `((${code})|0)`;
    return code;
}

function narrow(code: string, t: Extract<Tipo, { k: 'int' }>): string {
    switch (t.bytes) {
        case 1:
            return t.sinal ? `((${code})<<24>>24)` : `((${code})&255)`;
        case 2:
            return t.sinal ? `((${code})<<16>>16)` : `((${code})&65535)`;
        case 4:
            return t.sinal ? `((${code})|0)` : `((${code})>>>0)`;
        default:
            return code;
    }
}

function carregar(t: Tipo, a: string): string {
    switch (t.k) {
        case 'int':
            if (t.bytes === 1) return t.sinal ? `$L8(${a})` : `$LU8(${a})`;
            if (t.bytes === 2) return t.sinal ? `$L16(${a})` : `$LU16(${a})`;
            if (t.bytes === 4) return t.sinal ? `$L32(${a})` : `($L32(${a})>>>0)`;
            return `$L64(${a})`;
        case 'float':
            return t.bytes === 4 ? `$LF32(${a})` : `$LF64(${a})`;
        case 'ptr':
            return `$L32(${a})`;
        default:
            return a;
    }
}

function armazenar(t: Tipo, a: string, v: string): string {
    switch (t.k) {
        case 'int':
            if (t.bytes === 1) return t.sinal ? `$S8(${a},${v})` : `($S8(${a},${v})&255)`;
            if (t.bytes === 2) return t.sinal ? `$S16(${a},${v})` : `($S16(${a},${v})&65535)`;
            if (t.bytes === 4) return t.sinal ? `$S32(${a},${v})` : `($S32(${a},${v})>>>0)`;
            return `$S64(${a},${v})`;
        case 'float':
            return t.bytes === 4 ? `$SF32(${a},${v})` : `$SF64(${a},${v})`;
        case 'ptr':
            return `$S32(${a},${v})`;
        default:
            return erro('não dá para guardar este tipo assim', 0);
    }
}

function valorZero(_t: Tipo): string {
    return '0';
}

interface EstadoDaFuncao {
    funcao: Funcao;
    escopos: Array<Map<string, Simbolo>>;
    declaradas: string[];
    temps: number;
    frame: number;
    enderecoTomado: Set<string>;
    profundidadeDeLaco: number;
    profundidadeDeSwitch: number;
    contador: number;
    vars: number[];
}

export class Gerador {
    private readonly globais = new Map<string, Simbolo>();
    private readonly funcoesIdx: Array<{ nome: string; builtin: Builtin | null }> = [];
    private readonly textos = new Map<string, number>();
    private st!: EstadoDaFuncao;
    private saida: string[] = [];
    private readonly initsGlobais: string[] = [];
    private readonly constantes: Map<string, number>;

    constructor(
        private readonly prog: Programa,
        private readonly rt: Runtime,
        private readonly builtins: Record<string, Builtin>,
    ) {
        this.constantes = prog.constantesDeEnum;
    }

    // ---------- símbolos ----------
    private registrarFuncao(nome: string, t: Extract<Tipo, { k: 'func' }>, builtin: Builtin | null): Simbolo {
        const existente = this.globais.get(nome);
        if (existente && existente.s === 'func') return existente;
        const idx = this.funcoesIdx.length;
        this.funcoesIdx.push({ nome, builtin });
        const sim: Simbolo = { s: 'func', nome, t, idx, builtin };
        this.globais.set(nome, sim);
        return sim;
    }

    private buscar(nome: string): Simbolo | null {
        if (this.st) {
            for (let i = this.st.escopos.length - 1; i >= 0; i--) {
                const s = this.st.escopos[i].get(nome);
                if (s) return s;
            }
        }
        const g = this.globais.get(nome);
        if (g) return g;
        const c = this.constantes.get(nome);
        if (c !== undefined) return { s: 'enum', v: c };
        return null;
    }

    private textoEstatico(bytes: number[]): number {
        const chave = bytes.join(',');
        let a = this.textos.get(chave);
        if (a === undefined) {
            a = this.rt.guardarTexto(bytes);
            this.textos.set(chave, a);
        }
        return a;
    }

    // ---------- programa ----------
    gerar(): { fonte: string; funcoes: string[] } {
        // Builtins entram como funções conhecidas (o jogador pode declarar de novo sem efeito).
        for (const [nome, b] of Object.entries(this.builtins)) {
            this.registrarFuncao(nome, { k: 'func', ret: b.ret, params: b.params, variadica: b.variadica === true }, b);
        }
        // Funções do jogador (primeiro os nomes, para chamadas adiantadas e recursão mútua).
        const usuarias: Funcao[] = [];
        for (const f of this.prog.funcoes) {
            if (this.builtins[f.nome]) {
                if (f.corpo) erro(`'${f.nome}' já existe no jogo (é uma função da biblioteca do C); use outro nome`, f.linha);
                continue;
            }
            const ja = this.globais.get(f.nome);
            if (f.corpo) {
                if (ja && ja.s === 'func' && this.definidas.has(f.nome)) erro(`a função '${f.nome}' foi definida duas vezes`, f.linha);
                this.definidas.add(f.nome);
                usuarias.push(f);
            }
            if (!ja) this.registrarFuncao(f.nome, f.tipo, null);
            else if (ja.s === 'func' && f.corpo) ja.t = f.tipo;
        }
        for (const f of this.prog.funcoes) {
            if (!f.corpo && !this.builtins[f.nome] && !this.definidas.has(f.nome)) {
                // Protótipo sem definição: só é erro se alguém chamar.
            }
        }
        // Globais.
        for (const g of this.prog.globais) this.globalNova(g);
        // Corpo das funções.
        for (const f of usuarias) this.saida.push(...this.funcao(f));
        // Tabela de funções para ponteiros.
        const corpoGlobais = this.initsGlobais.join('\n');
        const fonte = `"use strict";
const {L8:$L8,LU8:$LU8,L16:$L16,LU16:$LU16,L32:$L32,L64:$L64,LF32:$LF32,LF64:$LF64,S8:$S8,S16:$S16,S32:$S32,S64:$S64,SF32:$SF32,SF64:$SF64,DIV:$DIV,MOD:$MOD,DIVU:$DIVU,MODU:$MODU,DIVL:$DIVL,MODL:$MODL,BITL:$BITL,tick:$tick,entrarQuadro:$eq,sairQuadro:$sq}=$R;
const $B=$R.bi;
let $l=0;
$R.linha=()=>$l;
${this.saida.join('\n')}
function $iniciarGlobais(){
${corpoGlobais}
}
return {${usuarias.map((f) => `${JSON.stringify(f.nome)}:${this.nomeJs(f.nome)}`).join(',')}${usuarias.length ? ',' : ''}$iniciarGlobais};`;
        return { fonte, funcoes: this.funcoesIdx.map((f) => f.nome) };
    }

    private readonly definidas = new Set<string>();

    enderecoDeFuncao(nome: string): number | null {
        const s = this.globais.get(nome);
        return s && s.s === 'func' ? BASE_FUNCOES + s.idx : null;
    }
    get tabelaDeFuncoes(): Array<{ nome: string; builtin: Builtin | null }> {
        return this.funcoesIdx;
    }
    tipoDaFuncao(nome: string): Extract<Tipo, { k: 'func' }> | null {
        const s = this.globais.get(nome);
        return s && s.s === 'func' ? s.t : null;
    }

    private nomeJs(nome: string): string {
        return `f_${nome}`;
    }

    private globalNova(g: Declarador): void {
        if (this.globais.has(g.nome) && this.globais.get(g.nome)!.s !== 'func') erro(`'${g.nome}' foi declarada duas vezes`, g.linha);
        let t = g.tipo;
        if (t.k === 'array' && t.n === null && g.init) {
            t = { k: 'array', de: t.de, n: g.init.k === 'lista' ? g.init.itens.length : g.init.k === 'str' ? g.init.bytes.length + 1 : 0 };
        }
        const tam = Math.max(tamanhoDe(t), 1);
        const addr = this.rt.reservarEstatico(tam, false, true);
        this.globais.set(g.nome, { s: 'glob', addr, t });
        if (g.init) {
            // Rodado uma vez, antes do programa: precisa de um estado de função para emitir.
            this.st = this.novoEstado({ nome: '$globais', tipo: { k: 'func', ret: VOID, params: [], variadica: false }, params: [], corpo: null, linha: g.linha, estatica: false });
            const linhas = this.emitirInicial(String(addr), t, g.init, g.linha);
            this.initsGlobais.push(...linhas.map((l) => `  ${l}`));
            const extra = this.st.declaradas.length ? `  let ${this.st.declaradas.join(',')};` : '';
            if (extra) this.initsGlobais.unshift(extra);
            this.st = undefined as unknown as EstadoDaFuncao;
        }
    }

    // ---------- funções ----------
    private novoEstado(f: Funcao): EstadoDaFuncao {
        return { funcao: f, escopos: [new Map()], declaradas: [], temps: 0, frame: 0, enderecoTomado: new Set(), profundidadeDeLaco: 0, profundidadeDeSwitch: 0, contador: 0, vars: [] };
    }

    private temp(): string {
        const n = `$t${this.st.temps++}`;
        this.st.declaradas.push(n);
        return n;
    }

    private nomeLocal(nome: string): string {
        return `v_${nome}_${this.st.contador++}`;
    }

    private funcao(f: Funcao): string[] {
        this.st = this.novoEstado(f);
        this.coletarEnderecos(f.corpo as Stmt);
        const params: string[] = [];
        const prologo: string[] = [];
        for (const p of f.params) {
            if (p.nome === '') continue;
            const t = decair(p.tipo);
            if (this.st.enderecoTomado.has(p.nome) || t.k === 'struct') {
                if (t.k === 'struct') erro(`o parâmetro '${p.nome}' é uma struct por valor: use um ponteiro (struct ${t.def.tag ?? ''} *)`, f.linha);
                const js = `a_${p.nome}`;
                params.push(js);
                const off = this.alocarFrame(t);
                this.st.escopos[0].set(p.nome, { s: 'mem', off, t });
                prologo.push(armazenar(t, `($fp+${off})`, js) + ';');
            } else {
                const js = this.nomeLocal(p.nome);
                params.push(js);
                this.st.escopos[0].set(p.nome, { s: 'reg', js, t });
            }
        }
        for (let i = f.params.length; i < f.tipo.params.length; i++) params.push(`$p${i}`);
        const corpo = this.stmt(f.corpo as Stmt, true);
        const retorno = f.tipo.ret.k === 'void' ? '' : '  return 0;';
        const decl = this.st.declaradas.length ? `  let ${this.st.declaradas.map((d) => `${d}=0`).join(',')};` : '';
        const linhas: string[] = [];
        linhas.push(`function ${this.nomeJs(f.nome)}(${params.join(',')}){`);
        linhas.push(`  $l=${f.linha};`);
        linhas.push('  $tick();');
        if (decl) linhas.push(decl);
        if (this.st.frame > 0) {
            const n = this.st.frame;
            linhas.push(`  const $fp=$eq(${n},[${this.st.vars.join(',')}]);`);
            linhas.push('  try{');
            linhas.push(...prologo.map((l) => '  ' + l));
            linhas.push(...corpo.map((l) => '  ' + l));
            linhas.push(retorno ? '  ' + retorno : '');
            linhas.push(`  }finally{$sq($fp,${n});}`);
        } else {
            linhas.push(...corpo);
            if (retorno) linhas.push(retorno);
        }
        linhas.push('}');
        this.st = undefined as unknown as EstadoDaFuncao;
        return linhas;
    }

    private alocarFrame(t: Tipo): number {
        const tam = Math.max(tamanhoDe(t), 1);
        const alinh = Math.min(8, Math.max(1, t.k === 'array' ? tamanhoDe(t.de) : tamanhoDe(t)));
        const a = [1, 2, 4, 8].includes(alinh) ? alinh : 8;
        let off = Math.ceil(this.st.frame / a) * a;
        // Um vão entre variáveis: a escrita que passa do vetor é pega.
        off += 0;
        this.st.frame = off + tam + 8;
        this.st.vars.push(off, tam);
        return off;
    }

    /** Nomes cujo endereço é tomado (&x) ou que são usados como vetor/struct: moram na memória, não em variável JS. */
    private coletarEnderecos(s: Stmt): void {
        const visE = (e: Expr | null): void => {
            if (!e) return;
            switch (e.k) {
                case 'un':
                    if (e.op === '&') this.raiz(e.e);
                    visE(e.e);
                    break;
                case 'bin':
                case 'asg':
                case 'virgula':
                    visE(e.a);
                    visE(e.b);
                    break;
                case 'cond':
                    visE(e.c);
                    visE(e.a);
                    visE(e.b);
                    break;
                case 'call':
                    visE(e.f);
                    e.args.forEach(visE);
                    break;
                case 'idx':
                    visE(e.a);
                    visE(e.i);
                    break;
                case 'mem':
                    if (!e.seta) this.raiz(e.e);
                    visE(e.e);
                    break;
                case 'cast':
                case 'sizeofE':
                case 'inc':
                    visE(e.e);
                    break;
                case 'lista':
                    e.itens.forEach(visE);
                    break;
            }
        };
        const visS = (x: Stmt | null): void => {
            if (!x) return;
            switch (x.k) {
                case 'bloco':
                    x.itens.forEach(visS);
                    break;
                case 'decl':
                    x.itens.forEach((d) => visE(d.init));
                    break;
                case 'expr':
                    visE(x.e);
                    break;
                case 'if':
                    visE(x.c);
                    visS(x.a);
                    visS(x.b);
                    break;
                case 'while':
                case 'do':
                    visE(x.c);
                    visS(x.corpo);
                    break;
                case 'for':
                    visS(x.init);
                    visE(x.c);
                    visE(x.passo);
                    visS(x.corpo);
                    break;
                case 'return':
                    visE(x.e);
                    break;
                case 'switch':
                    visE(x.e);
                    visS(x.corpo);
                    break;
            }
        };
        visS(s);
    }

    private raiz(e: Expr): void {
        if (e.k === 'id') this.st.enderecoTomado.add(e.nome);
        else if (e.k === 'mem' && !e.seta) this.raiz(e.e);
        else if (e.k === 'idx') this.raiz(e.a);
    }

    // ---------- comandos ----------
    private stmt(s: Stmt, raizDaFuncao = false): string[] {
        switch (s.k) {
            case 'bloco': {
                this.st.escopos.push(new Map());
                const saida: string[] = [];
                let viuCodigo = false;
                for (const x of s.itens) {
                    if (x.k === 'decl') {
                        if (viuCodigo) erro('declaração depois de um comando: em C89 as variáveis são declaradas no começo do bloco (mixing declarations and code is a C99 extension)', x.linha);
                    } else if (x.k !== 'vazio') viuCodigo = true;
                    saida.push(...this.stmt(x));
                }
                this.st.escopos.pop();
                return raizDaFuncao ? saida : ['{', ...saida.map((l) => '  ' + l), '}'];
            }
            case 'decl':
                return s.itens.flatMap((d) => this.declLocal(d));
            case 'expr':
                return [`$l=${s.linha};`, this.efeito(s.e) + ';'];
            case 'if': {
                const c = this.cond(this.expr(s.c));
                const a = this.corpo(s.a);
                const b = s.b ? this.corpo(s.b) : null;
                return [`$l=${s.linha};`, `if (${c}) ${a.join('\n')}` + (b ? ` else ${b.join('\n')}` : '')];
            }
            case 'while': {
                this.st.profundidadeDeLaco++;
                const c = this.cond(this.expr(s.c));
                const corpo = this.corpo(s.corpo);
                this.st.profundidadeDeLaco--;
                return [`$l=${s.linha};`, `while (${c}) { $tick();`, ...corpo, '}'];
            }
            case 'do': {
                this.st.profundidadeDeLaco++;
                const corpo = this.corpo(s.corpo);
                const c = this.cond(this.expr(s.c));
                this.st.profundidadeDeLaco--;
                return [`do { $tick();`, ...corpo, `} while (${c});`];
            }
            case 'for': {
                this.st.escopos.push(new Map());
                if (s.init?.k === 'decl') erro("declarar a variável dentro do 'for' é C99: declare antes do laço ('for' loop initial declarations are only allowed in C99 mode)", s.linha);
                const init = s.init ? this.stmt(s.init) : [];
                this.st.profundidadeDeLaco++;
                const c = s.c ? this.cond(this.expr(s.c)) : 'true';
                const passo = s.passo ? this.efeito(s.passo) : '';
                const corpo = this.corpo(s.corpo);
                this.st.profundidadeDeLaco--;
                this.st.escopos.pop();
                return ['{', ...init, `$l=${s.linha};`, `for (; ${c}; ${passo}) { $tick();`, ...corpo, '}', '}'];
            }
            case 'return': {
                const ret = this.st.funcao.tipo.ret;
                if (s.e === null) {
                    if (ret.k !== 'void') erro('esta função devolve um valor: falta o valor depois de return (return sem valor)', s.linha);
                    return [`$l=${s.linha};`, 'return;'];
                }
                if (ret.k === 'void') erro('uma função void não devolve valor', s.linha);
                const v = this.rvalor(this.expr(s.e));
                this.checarAtribuicao(v, ret, s.linha, `returning '${nomeDoTipo(v.t)}' from a function with result type '${nomeDoTipo(ret)}'`, 'devolve');
                return [`$l=${s.linha};`, `return ${cv(v.c, v.t, ret)};`];
            }
            case 'break':
                if (this.st.profundidadeDeLaco === 0 && this.st.profundidadeDeSwitch === 0) erro("'break' fora de um laço ou de um switch", s.linha);
                return ['break;'];
            case 'continue':
                if (this.st.profundidadeDeLaco === 0) erro("'continue' fora de um laço", s.linha);
                return ['continue;'];
            case 'switch': {
                const v = this.rvalor(this.expr(s.e));
                this.st.profundidadeDeSwitch++;
                const corpo = this.stmt(s.corpo, true);
                this.st.profundidadeDeSwitch--;
                return [`$l=${s.linha};`, `switch (${cv(v.c, v.t, INT)}) {`, ...corpo, '}'];
            }
            case 'case':
                return [`case ${avaliarConstante(s.e, this.constantes)}:`];
            case 'default':
                return ['default:'];
            case 'vazio':
                return [];
        }
    }

    private corpo(s: Stmt): string[] {
        if (s.k === 'bloco') return this.stmt(s);
        return ['{', ...this.stmt(s), '}'];
    }

    private declLocal(d: Declarador): string[] {
        const escopo = this.st.escopos[this.st.escopos.length - 1];
        if (escopo.has(d.nome)) erro(`'${d.nome}' foi declarada duas vezes neste bloco`, d.linha);
        let t = d.tipo;
        if (t.k === 'func') erro(`'${d.nome}': declarar função dentro de função não é suportado`, d.linha);
        if (t.k === 'array' && t.n === null && d.init) {
            t = { k: 'array', de: t.de, n: d.init.k === 'lista' ? d.init.itens.length : d.init.k === 'str' ? d.init.bytes.length + 1 : 0 };
        }
        if (t.k === 'struct' && !t.def.completo) erro(`'${d.nome}' tem tipo incompleto (struct ${t.def.tag ?? ''} não foi definida)`, d.linha);
        if (d.estatica) {
            const addr = this.rt.reservarEstatico(Math.max(tamanhoDe(t), 1), false, true);
            escopo.set(d.nome, { s: 'glob', addr, t });
            if (d.init) {
                const linhas = this.emitirInicial(String(addr), t, d.init, d.linha);
                this.initsGlobais.push(...linhas.map((l) => `  ${l}`));
            }
            return [];
        }
        const noFrame = t.k === 'array' || t.k === 'struct' || this.st.enderecoTomado.has(d.nome);
        if (noFrame) {
            const off = this.alocarFrame(t);
            escopo.set(d.nome, { s: 'mem', off, t });
            const saida: string[] = [`$l=${d.linha};`];
            if (d.init) saida.push(...this.emitirInicial(`($fp+${off})`, t, d.init, d.linha));
            return saida;
        }
        const js = this.nomeLocal(d.nome);
        this.st.declaradas.push(js);
        escopo.set(d.nome, { s: 'reg', js, t });
        if (!d.init) return [];
        if (d.init.k === 'lista') erro(`'${d.nome}' é um valor simples: não use { } para inicializar`, d.linha);
        const v = this.rvalor(this.expr(d.init));
        this.checarAtribuicao(v, t, d.linha, `initializing '${nomeDoTipo(t)}' with an expression of type '${nomeDoTipo(v.t)}'`, 'inicializa');
        return [`$l=${d.linha};`, `${js} = ${cv(v.c, v.t, t)};`];
    }

    /** Guarda o valor inicial de uma variável de memória (escalar, vetor, struct ou texto). */
    private emitirInicial(addr: string, t: Tipo, init: Expr, linha: number): string[] {
        if (t.k === 'array') {
            if (init.k === 'str' && t.de.k === 'int' && t.de.bytes === 1) {
                const n = t.n ?? init.bytes.length + 1;
                const saida: string[] = [];
                for (let i = 0; i < n; i++) saida.push(`$S8(${addr}+${i},${i < init.bytes.length ? init.bytes[i] : 0});`);
                return saida;
            }
            if (init.k !== 'lista') return erro('um vetor se inicializa com { ... }', linha);
            const saida: string[] = [];
            const tam = tamanhoDe(t.de);
            const n = t.n ?? init.itens.length;
            if (init.itens.length > n) erro('valores demais na inicialização do vetor', linha);
            for (let i = 0; i < n; i++) {
                const it = init.itens[i];
                if (it) saida.push(...this.emitirInicial(`(${addr}+${i * tam})`, t.de, it, linha));
                else saida.push(...this.zerar(`(${addr}+${i * tam})`, t.de));
            }
            return saida;
        }
        if (t.k === 'struct') {
            if (init.k !== 'lista') {
                const v = this.expr(init);
                if (v.t.k !== 'struct' || v.t.def !== t.def) erro('inicialização de struct incompatível', linha);
                return [`$R.copiar(${addr},${v.c},${t.def.tamanho});`];
            }
            const campos = t.def.uniao ? t.def.campos.slice(0, 1) : t.def.campos;
            if (init.itens.length > campos.length) erro('valores demais na inicialização da struct', linha);
            const saida: string[] = [];
            campos.forEach((c, i) => {
                const it = init.itens[i];
                if (it) saida.push(...this.emitirInicial(`(${addr}+${c.deslocamento})`, c.tipo, it, linha));
                else saida.push(...this.zerar(`(${addr}+${c.deslocamento})`, c.tipo));
            });
            return saida;
        }
        if (init.k === 'lista') {
            if (init.itens.length !== 1) erro('valor simples com várias coisas dentro de { }', linha);
            return this.emitirInicial(addr, t, init.itens[0], linha);
        }
        const v = this.rvalor(this.expr(init));
        this.checarAtribuicao(v, t, linha, `initializing '${nomeDoTipo(t)}' with an expression of type '${nomeDoTipo(v.t)}'`, 'inicializa');
        return [armazenar(t, addr, cv(v.c, v.t, t)) + ';'];
    }

    private zerar(addr: string, t: Tipo): string[] {
        if (t.k === 'array') return [`$R.zerar(${addr},${tamanhoDe(t)});`];
        if (t.k === 'struct') return [`$R.zerar(${addr},${t.def.tamanho});`];
        return [armazenar(t, addr, valorZero(t)) + ';'];
    }

    // ---------- expressões ----------
    private efeito(e: Expr): string {
        // Expressão usada só pelo efeito: dispensa o valor de ++/-- e atribuições.
        if (e.k === 'inc') {
            const v = this.expr({ ...e, pre: true });
            return v.c;
        }
        return this.expr(e).c;
    }

    private rvalor(v: Val): Val {
        if (v.t.k === 'array') return { c: v.c, t: ptr(v.t.de) };
        if (v.t.k === 'func') return { c: v.c, t: ptr(v.t) };
        return v;
    }

    private cond(v: Val): string {
        v = this.rvalor(v);
        if (v.t.k === 'struct') return erro('uma struct não pode ser usada como condição', 0);
        if (v.b !== undefined) return v.b;
        return `(${v.c}) !== 0`;
    }

    /** Resultado booleano de comparações e lógicos: marcado para o `cond` usar direto. */
    private bool(js: string): Val {
        return { c: `(${js} ? 1 : 0)`, t: INT, b: js };
    }

    private expr(e: Expr): Val {
        switch (e.k) {
            case 'num':
                return { c: e.tipo.k === 'float' ? String(e.v) : e.tipo.k === 'int' && !e.tipo.sinal && e.tipo.bytes === 4 ? String(e.v >>> 0) : String(e.v), t: e.tipo, k: e.tipo.k === 'int' ? e.v : undefined };
            case 'str':
                return { c: String(this.textoEstatico(e.bytes)), t: ptr(CHAR) };
            case 'id':
                return this.identificador(e);
            case 'cast': {
                const v = this.rvalor(this.expr(e.e));
                if (e.tipo.k === 'void') return { c: `(${v.c}, 0)`, t: VOID };
                if (!ehEscalar(e.tipo) || !ehEscalar(v.t)) erro(`não dá para converter ${nomeDoTipo(v.t)} em ${nomeDoTipo(e.tipo)}`, e.linha);
                if (e.tipo.k === 'ptr' && v.t.k === 'float') erro('não dá para converter número com vírgula em ponteiro', e.linha);
                return { c: cv(v.c, v.t, e.tipo), t: e.tipo, k: v.k !== undefined && e.tipo.k === 'int' ? Number(this.constanteCast(v.k, e.tipo)) : undefined };
            }
            case 'sizeofT':
                return { c: String(tamanhoDe(e.tipo)), t: UINT, k: tamanhoDe(e.tipo) };
            case 'sizeofE': {
                const salvo = this.saida.length;
                const v = this.expr(e.e);
                this.saida.length = salvo;
                return { c: String(tamanhoDe(v.t)), t: UINT, k: tamanhoDe(v.t) };
            }
            case 'virgula': {
                const a = this.expr(e.a);
                const b = this.expr(e.b);
                return { c: `(${a.c}, ${b.c})`, t: b.t };
            }
            case 'cond': {
                const c = this.cond(this.expr(e.c));
                const a = this.rvalor(this.expr(e.a));
                const b = this.rvalor(this.expr(e.b));
                let t: Tipo;
                if (ehAritmetico(a.t) && ehAritmetico(b.t)) t = tipoComum(a.t, b.t);
                else if (a.t.k === 'ptr') t = a.t.para.k === 'void' && b.t.k === 'ptr' ? b.t : a.t;
                else if (b.t.k === 'ptr') t = b.t;
                else t = a.t;
                return { c: `(${c} ? ${cv(a.c, a.t, t)} : ${cv(b.c, b.t, t)})`, t };
            }
            case 'un':
                return this.unario(e);
            case 'bin':
                return this.binario(e);
            case 'asg':
                return this.atribuicao(e);
            case 'inc':
                return this.incremento(e);
            case 'idx':
                return this.indice(e);
            case 'mem':
                return this.membro(e);
            case 'call':
                return this.chamada(e);
            case 'lista':
                return erro('uma lista { ... } só vale para inicializar uma variável', e.linha);
        }
    }


    private constanteCast(k: number, t: Extract<Tipo, { k: 'int' }>): number {
        if (t.bytes === 1) return t.sinal ? (k << 24) >> 24 : k & 255;
        if (t.bytes === 2) return t.sinal ? (k << 16) >> 16 : k & 65535;
        if (t.bytes === 4) return t.sinal ? k | 0 : k >>> 0;
        return k;
    }

    private identificador(e: Extract<Expr, { k: 'id' }>): Val {
        const s = this.buscar(e.nome);
        if (!s) return erro(`'${e.nome}' não foi declarado (use of undeclared identifier '${e.nome}')`, e.linha);
        switch (s.s) {
            case 'reg':
                return { c: s.js, t: s.t, lv: { tipo: 'reg', js: s.js } };
            case 'mem': {
                const addr = `($fp+${s.off})`;
                return this.valorDeMemoria(s.t, addr);
            }
            case 'glob':
                return this.valorDeMemoria(s.t, String(s.addr));
            case 'func':
                return { c: String(BASE_FUNCOES + s.idx), t: s.t };
            case 'enum':
                return { c: String(s.v), t: INT, k: s.v };
        }
    }

    private valorDeMemoria(t: Tipo, addr: string): Val {
        if (t.k === 'array' || t.k === 'struct') return { c: addr, t, lv: { tipo: 'mem', addr } };
        return { c: carregar(t, addr), t, lv: { tipo: 'mem', addr } };
    }

    private unario(e: Extract<Expr, { k: 'un' }>): Val {
        if (e.op === '&') {
            const v = this.expr(e.e);
            if (v.t.k === 'func') return { c: v.c, t: ptr(v.t) };
            if (!v.lv) return erro("só se pode tomar o endereço (&) de uma variável, campo ou posição de vetor", e.linha);
            if (v.lv.tipo === 'reg') return erro(`não dá para pegar o endereço de '${(e.e as { nome?: string }).nome ?? 'isso'}'`, e.linha);
            return { c: v.lv.addr, t: ptr(v.t) };
        }
        if (e.op === '*') {
            const v = this.rvalor(this.expr(e.e));
            if (v.t.k !== 'ptr') return erro(`o * só vale em ponteiros, e isto é ${nomeDoTipo(v.t)} (indirection requires pointer operand)`, e.linha);
            if (v.t.para.k === 'void') return erro("não dá para usar * em um void * (ISO C does not allow indirection on operand of type 'const void *'): converta para o tipo certo antes", e.linha);
            if (v.t.para.k === 'func') return { c: v.c, t: v.t.para };
            return this.valorDeMemoria(v.t.para, v.c);
        }
        const v = this.rvalor(this.expr(e.e));
        if (e.op === '!') {
            if (!ehEscalar(v.t)) return erro('o ! precisa de um número ou ponteiro', e.linha);
            return this.bool(`(${v.c}) === 0`);
        }
        if (!ehAritmetico(v.t)) return erro(`a operação ${e.op} só vale para números`, e.linha);
        const t = v.t.k === 'int' && v.t.bytes < 4 ? INT : v.t;
        const c = cv(v.c, v.t, t);
        if (e.op === '+') return { c, t, k: v.k };
        if (e.op === '-') {
            if (t.k === 'float' || (t.k === 'int' && t.bytes === 8)) return { c: `(-${c})`, t };
            return { c: narrow(`-${c}`, t as Extract<Tipo, { k: 'int' }>), t, k: v.k !== undefined ? -v.k : undefined };
        }
        if (e.op === '~') {
            if (t.k !== 'int') return erro('o ~ só vale para inteiros', e.linha);
            if (t.bytes === 8) return { c: `$BITL('^',${c},-1)`, t };
            return { c: narrow(`~${c}`, t), t };
        }
        return erro(`operador ${e.op} desconhecido`, e.linha);
    }

    private binario(e: Extract<Expr, { k: 'bin' }>): Val {
        const op = e.op;
        if (op === '&&' || op === '||') {
            const a = this.cond(this.expr(e.a));
            const b = this.cond(this.expr(e.b));
            return this.bool(`(${a}) ${op} (${b})`);
        }
        const a = this.rvalor(this.expr(e.a));
        const b = this.rvalor(this.expr(e.b));
        const linha = e.linha;
        const relacional = ['<', '>', '<=', '>=', '==', '!='].includes(op);
        // ponteiros
        if (a.t.k === 'ptr' || b.t.k === 'ptr') {
            if (relacional) {
                if (a.t.k === 'ptr' && b.t.k === 'ptr') this.checarPonteiros(a.t, b.t, linha, `comparison of distinct pointer types ('${nomeDoTipo(a.t)}' and '${nomeDoTipo(b.t)}')`);
                else if (!(ehNuloConst(a) || ehNuloConst(b))) erro(`não dá para comparar ponteiro com número (comparison between pointer and integer): use NULL ou compare com outro ponteiro`, linha);
                return this.bool(`(${a.c}) ${op === '==' ? '===' : op === '!=' ? '!==' : op} (${b.c})`);
            }
            if (op === '+' || op === '-') {
                if (a.t.k === 'ptr' && b.t.k === 'ptr') {
                    if (op === '+') return erro('não dá para somar dois ponteiros', linha);
                    const tam = tamanhoDe(a.t.para);
                    return { c: tam === 1 ? `((${a.c} - ${b.c})|0)` : `(((${a.c} - ${b.c})|0) / ${tam} | 0)`, t: INT };
                }
                const p = a.t.k === 'ptr' ? a : b;
                const n = a.t.k === 'ptr' ? b : a;
                if (n.t.k !== 'int') return erro('o deslocamento de um ponteiro precisa ser inteiro', linha);
                if (op === '-' && a.t.k !== 'ptr') return erro('não dá para subtrair um ponteiro de um número', linha);
                const tam = tamanhoDe((p.t as Extract<Tipo, { k: 'ptr' }>).para);
                if ((p.t as Extract<Tipo, { k: 'ptr' }>).para.k === 'void') erro('aritmética com void * não existe em C padrão: converta para char * ou para o tipo certo', linha);
                const passo = n.k !== undefined ? String(n.k * tam) : tam === 1 ? cv(n.c, n.t, INT) : `Math.imul(${cv(n.c, n.t, INT)},${tam})`;
                return { c: `((${p.c} ${op} ${passo})|0)`, t: p.t };
            }
            return erro(`o operador ${op} não vale para ponteiros`, linha);
        }
        if (!ehAritmetico(a.t) || !ehAritmetico(b.t)) return erro(`o operador ${op} só vale para números (${nomeDoTipo(a.t)} e ${nomeDoTipo(b.t)})`, linha);
        // deslocamentos: o tipo é o do primeiro operando
        if (op === '<<' || op === '>>') {
            const ta = a.t.k === 'int' && a.t.bytes < 4 ? INT : a.t;
            if (ta.k !== 'int' || b.t.k !== 'int') return erro('deslocamento só vale para inteiros', linha);
            const ca = cv(a.c, a.t, ta);
            const cb = cv(b.c, b.t, INT);
            if (ta.bytes === 8) return { c: `$BITL('${op}',${ca},${cb})`, t: ta };
            if (op === '<<') return { c: narrow(`${ca}<<${cb}`, ta), t: ta };
            return { c: ta.sinal ? `(${ca}>>${cb})` : `(${ca}>>>${cb})`, t: ta };
        }
        const t = tipoComum(a.t, b.t);
        const ca = cv(a.c, a.t, t);
        const cb = cv(b.c, b.t, t);
        if (relacional) {
            const js = op === '==' ? '===' : op === '!=' ? '!==' : op;
            return this.bool(`(${ca}) ${js} (${cb})`);
        }
        let k: number | undefined;
        if (a.k !== undefined && b.k !== undefined && t.k === 'int' && t.bytes === 4) {
            try {
                k = avaliarConstante(e, this.constantes);
            } catch {
                k = undefined;
            }
        }
        return { c: this.aritmetica(op, ca, cb, t, linha), t, k };
    }

    private aritmetica(op: string, ca: string, cb: string, t: Tipo, linha: number): string {
        if (t.k === 'float') {
            const r = op === '%' ? erro('o % só vale para inteiros', linha) : `(${ca} ${op} ${cb})`;
            return t.bytes === 4 ? `Math.fround${r}` : r;
        }
        const it = t as Extract<Tipo, { k: 'int' }>;
        if (it.bytes === 8) {
            if (op === '/') return `$DIVL(${ca},${cb})`;
            if (op === '%') return `$MODL(${ca},${cb})`;
            if (op === '&' || op === '|' || op === '^') return `$BITL('${op}',${ca},${cb})`;
            return `(${ca} ${op} ${cb})`;
        }
        switch (op) {
            case '+':
            case '-':
                return it.sinal ? `((${ca} ${op} ${cb})|0)` : `((${ca} ${op} ${cb})>>>0)`;
            case '*':
                return it.sinal ? `Math.imul(${ca},${cb})` : `(Math.imul(${ca},${cb})>>>0)`;
            case '/':
                return it.sinal ? `$DIV(${ca},${cb})` : `$DIVU(${ca},${cb})`;
            case '%':
                return it.sinal ? `$MOD(${ca},${cb})` : `$MODU(${ca},${cb})`;
            case '&':
            case '|':
            case '^':
                return it.sinal ? `(${ca} ${op} ${cb})` : `((${ca} ${op} ${cb})>>>0)`;
        }
        return erro(`operador ${op} desconhecido`, linha);
    }

    private checarPonteiros(para: Tipo, de: Tipo, linha: number, detalhe: string): void {
        if (para.k !== 'ptr' || de.k !== 'ptr') return;
        const a = para.para;
        const b = de.para;
        if (a.k === 'void' || b.k === 'void') return;
        if (mesmoTipo(a, b)) return;
        if (a.k === 'int' && b.k === 'int' && a.bytes === 1 && b.bytes === 1) return;
        if (a.k === 'int' && b.k === 'int' && a.bytes === b.bytes && a.sinal !== b.sinal) return;
        if (a.k === 'func' && b.k === 'func') return;
        erro(`os ponteiros são de tipos diferentes: ${nomeDoTipo(de)} onde se espera ${nomeDoTipo(para)} (incompatible pointer types: ${detalhe})`, linha);
    }

    /** Confere se um valor pode ser guardado em `para`. */
    private checarAtribuicao(v: Val, para: Tipo, linha: number, detalhe: string, verbo: string): void {
        const de = decair(v.t);
        para = decair(para);
        if (para.k === 'struct') {
            if (de.k !== 'struct' || de.def !== para.def) erro(`${nomeDoTipo(de)} não cabe em ${nomeDoTipo(para)}`, linha);
            return;
        }
        if (para.k === 'void') return;
        if (de.k === 'struct' || de.k === 'void') erro(`${nomeDoTipo(de)} não pode ser usado como valor aqui`, linha);
        if (para.k === 'ptr') {
            if (de.k === 'ptr') return this.checarPonteiros(para, de, linha, detalhe);
            if (de.k === 'int' && ehNuloConst(v)) return;
            erro(`um número está sendo usado como ponteiro (incompatible integer to pointer conversion ${detalhe}): use NULL ou um ponteiro de verdade`, linha);
        }
        if (de.k === 'ptr' && para.k === 'int') {
            erro(`um ponteiro (${nomeDoTipo(de)}) está sendo usado como número (incompatible pointer to integer conversion ${detalhe}): talvez falte um * para pegar o valor`, linha);
        }
        if (de.k === 'ptr' && para.k === 'float') erro('um ponteiro não vira número com vírgula', linha);
        void verbo;
    }

    private atribuicao(e: Extract<Expr, { k: 'asg' }>): Val {
        const alvo = this.expr(e.a);
        if (!alvo.lv) return erro('o lado esquerdo do = precisa ser uma variável, campo ou posição de vetor (expression is not assignable)', e.linha);
        if (alvo.t.k === 'array') return erro('não se atribui a um vetor inteiro: copie os elementos (ou use strcpy/memcpy)', e.linha);
        if (alvo.t.k === 'func') return erro('não dá para atribuir a uma função', e.linha);
        const alvoT = alvo.t;
        const v = this.rvalor(this.expr(e.b));
        if (alvoT.k === 'struct') {
            if (e.op !== '=') return erro('só o = vale para struct', e.linha);
            if (v.t.k !== 'struct' || v.t.def !== alvoT.def) return erro(`${nomeDoTipo(v.t)} não cabe em ${nomeDoTipo(alvoT)}`, e.linha);
            return { c: `$R.copiar(${(alvo.lv as { addr: string }).addr},${v.c},${alvoT.def.tamanho})`, t: alvoT };
        }
        let valor: string;
        if (e.op === '=') {
            this.checarAtribuicao(v, alvoT, e.linha, `assigning to '${nomeDoTipo(alvoT)}' from '${nomeDoTipo(v.t)}'`, 'atribui');
            valor = cv(v.c, v.t, alvoT);
            if (alvo.lv.tipo === 'reg') return { c: `(${alvo.lv.js} = ${valor})`, t: alvoT, lv: undefined };
            return { c: armazenar(alvoT, alvo.lv.addr, valor), t: alvoT };
        }
        // atribuição composta: a op= b  →  a = (a op b)
        const op = e.op.slice(0, -1);
        if (alvoT.k === 'ptr') {
            if ((op !== '+' && op !== '-') || v.t.k !== 'int') return erro('com ponteiro só valem += e -= com um inteiro', e.linha);
            const tam = tamanhoDe(alvoT.para);
            const passo = v.k !== undefined ? String(v.k * tam) : `Math.imul(${cv(v.c, v.t, INT)},${tam})`;
            if (alvo.lv.tipo === 'reg') return { c: `(${alvo.lv.js} = (${alvo.lv.js} ${op} ${passo})|0)`, t: alvoT };
            const t = this.temp();
            return { c: `(${t} = ${alvo.lv.addr}, ${armazenar(alvoT, t, `(${carregar(alvoT, t)} ${op} ${passo})|0`)})`, t: alvoT };
        }
        if (!ehAritmetico(alvoT) || !ehAritmetico(v.t)) return erro(`o operador ${e.op} só vale para números`, e.linha);
        const ler = alvo.lv.tipo === 'reg' ? alvo.lv.js : null;
        const tmp = alvo.lv.tipo === 'mem' ? this.temp() : null;
        const lido = ler ?? carregar(alvoT, tmp as string);
        let calc: string;
        if (op === '<<' || op === '>>') {
            const ta = alvoT.k === 'int' && alvoT.bytes < 4 ? INT : alvoT;
            if (ta.k !== 'int' || v.t.k !== 'int') return erro('deslocamento só vale para inteiros', e.linha);
            const ca = cv(lido, alvoT, ta);
            const cb = cv(v.c, v.t, INT);
            calc = ta.bytes === 8 ? `$BITL('${op}',${ca},${cb})` : op === '<<' ? narrow(`${ca}<<${cb}`, ta) : ta.sinal ? `(${ca}>>${cb})` : `(${ca}>>>${cb})`;
            calc = cv(calc, ta, alvoT);
        } else {
            const t = tipoComum(alvoT, v.t);
            calc = cv(this.aritmetica(op, cv(lido, alvoT, t), cv(v.c, v.t, t), t, e.linha), t, alvoT);
        }
        if (alvo.lv.tipo === 'reg') return { c: `(${alvo.lv.js} = ${calc})`, t: alvoT };
        return { c: `(${tmp} = ${alvo.lv.addr}, ${armazenar(alvoT, tmp as string, calc)})`, t: alvoT };
    }

    private incremento(e: Extract<Expr, { k: 'inc' }>): Val {
        const alvo = this.expr(e.e);
        if (!alvo.lv) return erro(`o ${e.op} precisa de uma variável, campo ou posição de vetor`, e.linha);
        const t = alvo.t;
        if (t.k !== 'int' && t.k !== 'float' && t.k !== 'ptr') return erro(`o ${e.op} não vale para ${nomeDoTipo(t)}`, e.linha);
        const passo = t.k === 'ptr' ? tamanhoDe(t.para) : 1;
        const sinal = e.op === '++' ? '+' : '-';
        const novo = (lido: string): string => {
            if (t.k === 'ptr') return `((${lido} ${sinal} ${passo})|0)`;
            if (t.k === 'float') return t.bytes === 4 ? `Math.fround(${lido} ${sinal} 1)` : `(${lido} ${sinal} 1)`;
            return t.bytes === 8 ? `(${lido} ${sinal} 1)` : narrow(`${lido} ${sinal} 1`, t);
        };
        const refazer = (valorNovo: string): string => valorNovo;
        void refazer;
        if (alvo.lv.tipo === 'reg') {
            const js = alvo.lv.js;
            if (e.pre) return { c: `(${js} = ${novo(js)})`, t };
            const tmp = this.temp();
            return { c: `(${tmp} = ${js}, ${js} = ${novo(tmp)}, ${tmp})`, t };
        }
        const a = this.temp();
        if (e.pre) return { c: `(${a} = ${alvo.lv.addr}, ${armazenar(t, a, novo(carregar(t, a)))})`, t };
        const v = this.temp();
        return { c: `(${a} = ${alvo.lv.addr}, ${v} = ${carregar(t, a)}, ${armazenar(t, a, novo(v))}, ${v})`, t };
    }

    private indice(e: Extract<Expr, { k: 'idx' }>): Val {
        let base = this.rvalor(this.expr(e.a));
        let idx = this.rvalor(this.expr(e.i));
        if (base.t.k !== 'ptr' && idx.t.k === 'ptr') [base, idx] = [idx, base];
        if (base.t.k !== 'ptr') return erro(`só se usa [ ] em vetor ou ponteiro, e isto é ${nomeDoTipo(base.t)} (subscripted value is not an array or pointer)`, e.linha);
        if (idx.t.k !== 'int') return erro('o índice de [ ] precisa ser inteiro', e.linha);
        const tam = tamanhoDe(base.t.para);
        if (base.t.para.k === 'void') return erro('não dá para usar [ ] em void *', e.linha);
        const deslocamento = idx.k !== undefined ? String(idx.k * tam) : tam === 1 ? cv(idx.c, idx.t, INT) : `Math.imul(${cv(idx.c, idx.t, INT)},${tam})`;
        const addr = `(${base.c} + ${deslocamento}|0)`;
        return this.valorDeMemoria(base.t.para, addr);
    }

    private membro(e: Extract<Expr, { k: 'mem' }>): Val {
        const b = this.expr(e.e);
        let def;
        let addr: string;
        if (e.seta) {
            const p = this.rvalor(b);
            if (p.t.k !== 'ptr' || p.t.para.k !== 'struct') {
                if (p.t.k === 'struct') return erro(`'${e.campo}': a variável é uma struct, não um ponteiro; use . em vez de -> (member reference type is not a pointer)`, e.linha);
                return erro(`o -> só vale para ponteiro de struct, e isto é ${nomeDoTipo(p.t)}`, e.linha);
            }
            def = p.t.para.def;
            addr = p.c;
        } else {
            if (b.t.k === 'ptr' && b.t.para.k === 'struct') {
                return erro(`a variável é um ponteiro (${nomeDoTipo(b.t)}); use -> em vez de . (member reference type '${nomeDoTipo(b.t)}' is a pointer; did you mean to use '->'?)`, e.linha);
            }
            if (b.t.k !== 'struct' || !b.lv || b.lv.tipo !== 'mem') return erro(`o . só vale para struct, e isto é ${nomeDoTipo(b.t)}`, e.linha);
            def = b.t.def;
            addr = b.lv.addr;
        }
        if (!def.completo) return erro(`a struct ${def.tag ?? ''} não foi definida (incomplete type)`, e.linha);
        const campo = def.campos.find((c) => c.nome === e.campo);
        if (!campo) return erro(`a struct ${def.tag ?? '(sem nome)'} não tem o campo '${e.campo}' (no member named '${e.campo}')`, e.linha);
        const a = campo.deslocamento === 0 ? addr : `(${addr} + ${campo.deslocamento}|0)`;
        return this.valorDeMemoria(campo.tipo, a);
    }

    private chamada(e: Extract<Expr, { k: 'call' }>): Val {
        let sim: Simbolo | null = null;
        let alvoPtr: Val | null = null;
        let ft: Extract<Tipo, { k: 'func' }>;
        if (e.f.k === 'id') {
            sim = this.buscar(e.f.nome);
            if (!sim) return erro(`a função '${e.f.nome}' não foi declarada (use of undeclared identifier '${e.f.nome}'): confira o nome e se ela vem antes de ser usada`, e.linha);
        }
        if (sim && sim.s === 'func') ft = sim.t;
        else {
            alvoPtr = this.rvalor(this.expr(e.f));
            if (alvoPtr.t.k !== 'ptr' || alvoPtr.t.para.k !== 'func') return erro('isto não é uma função para chamar (called object type is not a function)', e.linha);
            ft = alvoPtr.t.para;
        }
        const nome = e.f.k === 'id' ? e.f.nome : 'função';
        if (e.args.length < ft.params.length) return erro(`poucos argumentos para '${nome}': pede ${ft.params.length} e recebeu ${e.args.length} (too few arguments to function call)`, e.linha);
        if (e.args.length > ft.params.length && !ft.variadica) return erro(`argumentos demais para '${nome}': pede ${ft.params.length} e recebeu ${e.args.length} (too many arguments to function call)`, e.linha);
        const fixos: string[] = [];
        const extras: string[] = [];
        e.args.forEach((arg, i) => {
            const v = this.rvalor(this.expr(arg));
            if (i < ft.params.length) {
                const p = ft.params[i];
                const ehBuiltin = sim?.s === 'func' && sim.builtin !== null;
                if (!(ehBuiltin && p.k === 'ptr' && v.t.k === 'ptr')) {
                    this.checarAtribuicao(v, p, e.linha, `passing '${nomeDoTipo(v.t)}' to parameter of type '${nomeDoTipo(p)}'`, 'passa');
                }
                fixos.push(cv(v.c, v.t, p));
            } else {
                if (v.t.k === 'struct') erro('struct por valor não pode ir em printf', e.linha);
                extras.push(v.t.k === 'float' ? v.c : v.t.k === 'int' && v.t.bytes < 4 ? cv(v.c, v.t, INT) : v.c);
            }
        });
        const todos = [...fixos, ...(ft.variadica ? [`[${extras.join(',')}]`] : [])];
        if (sim && sim.s === 'func') {
            if (sim.builtin) {
                const rapido = ['malloc', 'free', 'realloc', 'calloc'].includes(sim.nome);
                return { c: rapido ? `$R.${sim.nome}(${todos.join(',')})` : `$B.${sim.nome}(${todos.join(',')})`, t: ft.ret };
            }
            if (!this.definidas.has(sim.nome)) return erro(`a função '${sim.nome}' foi declarada, mas não escrita (undefined reference to '${sim.nome}')`, e.linha);
            return { c: `${this.nomeJs(sim.nome)}(${todos.join(',')})`, t: ft.ret };
        }
        if (ft.variadica) return erro('chamar função variádica por ponteiro não é suportado', e.linha);
        return { c: `$R.chamarPonteiro(${(alvoPtr as Val).c})(${todos.join(',')})`, t: ft.ret };
    }
}
