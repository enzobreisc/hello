import { FalhaC } from './erros';

/** Onde cada coisa mora na memória do programa. Endereços abaixo de BASE nunca são válidos (ponteiro NULL e arredores). */
export const BASE = 0x10000;
/** Ponteiros para função são índices sob este valor; não apontam para dados. */
export const BASE_FUNCOES = 0x70000000;
export const MARCA_LIBERADO = 0xdd;
export const MARCA_NOVO = 0xcd;

export interface OpcoesDoRuntime {
    /** Memória total do programa em MB (dados, pilha e monte). */
    memoriaMb: number;
    /** Instante (performance.now) em que o tempo acaba. */
    prazo: number;
    /** Linha atual do programa (lida só quando algo dá errado). */
    linha: () => number;
}

export interface Bloco {
    tam: number;
    vivo: boolean;
}

export interface Contadores {
    malloc: number;
    calloc: number;
    realloc: number;
    free: number;
    freeNulo: number;
}

/** Sinaliza `exit()` do programa do jogador. */
export class SaidaC {
    constructor(public readonly codigo: number) {}
}

const TAM_PILHA = 2 * 1024 * 1024;
const TAM_SAIDA_MAX = 4 * 1024 * 1024;

export class Runtime {
    readonly buffer: ArrayBuffer;
    readonly U8: Uint8Array;
    readonly I8: Int8Array;
    readonly I16: Int16Array;
    readonly U16: Uint16Array;
    readonly I32: Int32Array;
    readonly F32: Float32Array;
    readonly F64: Float64Array;
    readonly DV: DataView;
    /** 0 = inválido, 1 = válido, 2 = liberado, 3 = só leitura (texto entre aspas). */
    readonly SH: Uint8Array;
    readonly limite: number;

    // regiões
    estaticoFim = BASE;
    private estaticoBase = BASE;
    private heapIni = 0;
    private heapPtr = 0;
    private heapFim = 0;
    sp = 0;
    private pilhaMin = 0;
    private usadoAteAgora = BASE;

    readonly blocos = new Map<number, Bloco>();
    vivos = 0;
    bytesVivos = 0;
    chamadas: Contadores = { malloc: 0, calloc: 0, realloc: 0, free: 0, freeNulo: 0 };
    private falhas = { malloc: new Set<number>(), calloc: new Set<number>(), realloc: new Set<number>() };
    /** Quantas leituras de memória caíram na janela vigiada (ver vigiar). */
    leiturasVigiadas = 0;
    private vigIni = 0;
    private vigFim = 0;
    private saida: string[] = [];
    private saidaTam = 0;
    prazo: number;
    linha: () => number;
    /** Funções do C (as do jogador e as da biblioteca) chamáveis por nome dentro dos builtins. */
    bi: Record<string, (...a: any[]) => number | void> = {};
    zonasGlobais: Array<[number, number]> = [];
    readonly funcoes: Array<(...a: number[]) => number> = [];
    private semente = 1;
    private contaTempo = 0;

    constructor(op: OpcoesDoRuntime) {
        this.limite = BASE + Math.max(1, Math.floor(op.memoriaMb)) * 1024 * 1024;
        this.buffer = new ArrayBuffer(this.limite);
        this.U8 = new Uint8Array(this.buffer);
        this.I8 = new Int8Array(this.buffer);
        this.I16 = new Int16Array(this.buffer);
        this.U16 = new Uint16Array(this.buffer);
        this.I32 = new Int32Array(this.buffer);
        this.F32 = new Float32Array(this.buffer);
        this.F64 = new Float64Array(this.buffer);
        this.DV = new DataView(this.buffer);
        this.SH = new Uint8Array(this.limite);
        this.prazo = op.prazo;
        this.linha = op.linha;
        this.sp = this.limite;
        this.pilhaMin = this.limite - TAM_PILHA;
    }

    // ---------- tempo ----------
    /** Chamado nas voltas dos laços: de tempos em tempos olha o relógio. */
    tick = (): void => {
        if ((++this.contaTempo & 0x3fff) === 0 && performance.now() > this.prazo) {
            throw new FalhaC('Tempo esgotado: o programa passou de 2 s e foi interrompido (talvez um laço que não termina).', 'tempo', this.linha());
        }
    };

    // ---------- falhas de memória ----------
    falha(msg: string, tipo: 'memoria' | 'execucao' = 'memoria'): never {
        throw new FalhaC(msg, tipo, this.linha());
    }

    private hex(a: number): string {
        return '0x' + (a >>> 0).toString(16).padStart(12, '0');
    }

    acessoInvalido(a: number, n: number, escrita: boolean): never {
        const verbo = escrita ? 'escreveu' : 'leu';
        const ends = `${n} byte${n > 1 ? 's' : ''} em ${this.hex(a)}`;
        const alvo = a >>> 0;
        if (alvo < BASE || alvo >= this.limite) {
            if (alvo < 4096) {
                this.falha(`Erro de memória (AddressSanitizer: SEGV on unknown address ${this.hex(alvo)}): ${verbo} ${ends}, perto do ponteiro NULL. Algum ponteiro não foi preenchido ou ficou NULL.`);
            }
            this.falha(`Erro de memória (AddressSanitizer: SEGV on unknown address ${this.hex(alvo)}): ${verbo} ${ends}, num endereço que não é do programa.`);
        }
        const s0 = this.SH[alvo];
        const s1 = this.SH[Math.min(alvo + n - 1, this.limite - 1)];
        if (s0 === 2 || s1 === 2) {
            this.falha(`Erro de memória (AddressSanitizer: heap-use-after-free): ${verbo} ${ends}, num bloco que já foi liberado com free. Guarde o que precisa antes do free.`);
        }
        if (s0 === 3 && escrita) {
            this.falha(`Erro de memória: escreveu ${ends} num texto entre aspas ("..."), que é só de leitura. Copie para um vetor antes de mudar.`);
        }
        const naPilha = alvo >= this.pilhaMin;
        this.falha(
            `Erro de memória (AddressSanitizer: ${naPilha ? 'stack' : 'heap'}-buffer-overflow): ${verbo} ${ends}, fora do bloco ou do vetor (passou do fim ou antes do início).`,
        );
    }

    // ---------- janela vigiada (c-2: conta leituras de v[]) ----------
    private recentes = [-1, -1, -1, -1];
    private prox = 0;
    /** Conta leituras novas: reler um dos 4 últimos endereços lidos (v[l] usado em várias contas) não é outra leitura. */
    private contarVigiada(a: number): void {
        if (this.recentes.includes(a)) return;
        this.leiturasVigiadas++;
        this.recentes[this.prox] = a;
        this.prox = (this.prox + 1) & 3;
    }
    vigiar(ini: number, fim: number): void {
        this.recentes = [-1, -1, -1, -1];
        this.vigIni = ini;
        this.vigFim = fim;
        this.leiturasVigiadas = 0;
    }
    get vigiando(): [number, number] {
        return [this.vigIni, this.vigFim];
    }

    // ---------- carga e armazenamento (usados pelo código gerado) ----------
    readonly L8 = (a: number): number => {
        if ((this.SH[a] & 1) === 0) this.acessoInvalido(a, 1, false);
        return this.I8[a];
    };
    readonly LU8 = (a: number): number => {
        if ((this.SH[a] & 1) === 0) this.acessoInvalido(a, 1, false);
        return this.U8[a];
    };
    readonly L16 = (a: number): number => {
        if ((this.SH[a] & this.SH[a + 1] & 1) === 0) this.acessoInvalido(a, 2, false);
        return (a & 1) === 0 ? this.I16[a >> 1] : this.DV.getInt16(a, true);
    };
    readonly LU16 = (a: number): number => {
        if ((this.SH[a] & this.SH[a + 1] & 1) === 0) this.acessoInvalido(a, 2, false);
        return (a & 1) === 0 ? this.U16[a >> 1] : this.DV.getUint16(a, true);
    };
    readonly L32 = (a: number): number => {
        if ((this.SH[a] & this.SH[a + 3] & 1) === 0) this.acessoInvalido(a, 4, false);
        if (a >= this.vigIni && a < this.vigFim) this.contarVigiada(a);
        return (a & 3) === 0 ? this.I32[a >> 2] : this.DV.getInt32(a, true);
    };
    readonly L64 = (a: number): number => {
        if ((this.SH[a] & this.SH[a + 7] & 1) === 0) this.acessoInvalido(a, 8, false);
        return Number(this.DV.getBigInt64(a, true));
    };
    readonly LF32 = (a: number): number => {
        if ((this.SH[a] & this.SH[a + 3] & 1) === 0) this.acessoInvalido(a, 4, false);
        return this.DV.getFloat32(a, true);
    };
    readonly LF64 = (a: number): number => {
        if ((this.SH[a] & this.SH[a + 7] & 1) === 0) this.acessoInvalido(a, 8, false);
        return this.DV.getFloat64(a, true);
    };
    readonly S8 = (a: number, v: number): number => {
        if (this.SH[a] !== 1) this.acessoInvalido(a, 1, true);
        this.U8[a] = v;
        return (v << 24) >> 24;
    };
    readonly S16 = (a: number, v: number): number => {
        if ((this.SH[a] & this.SH[a + 1]) !== 1) this.acessoInvalido(a, 2, true);
        this.DV.setInt16(a, v, true);
        return (v << 16) >> 16;
    };
    readonly S32 = (a: number, v: number): number => {
        if ((this.SH[a] & this.SH[a + 3]) !== 1) this.acessoInvalido(a, 4, true);
        if ((a & 3) === 0) this.I32[a >> 2] = v;
        else this.DV.setInt32(a, v, true);
        return v | 0;
    };
    readonly S64 = (a: number, v: number): number => {
        if ((this.SH[a] & this.SH[a + 7]) !== 1) this.acessoInvalido(a, 8, true);
        this.DV.setBigInt64(a, BigInt.asIntN(64, BigInt(Math.trunc(v))), true);
        return v;
    };
    readonly SF32 = (a: number, v: number): number => {
        if ((this.SH[a] & this.SH[a + 3]) !== 1) this.acessoInvalido(a, 4, true);
        this.DV.setFloat32(a, v, true);
        return Math.fround(v);
    };
    readonly SF64 = (a: number, v: number): number => {
        if ((this.SH[a] & this.SH[a + 7]) !== 1) this.acessoInvalido(a, 8, true);
        this.DV.setFloat64(a, v, true);
        return v;
    };

    // ---------- aritmética com checagem ----------
    readonly DIV = (a: number, b: number): number => {
        if (b === 0) this.falha('Divisão por zero (SIGFPE).', 'execucao');
        return (a / b) | 0;
    };
    readonly MOD = (a: number, b: number): number => {
        if (b === 0) this.falha('Divisão por zero (SIGFPE).', 'execucao');
        return (a % b) | 0;
    };
    readonly DIVU = (a: number, b: number): number => {
        if (b === 0) this.falha('Divisão por zero (SIGFPE).', 'execucao');
        return Math.floor(a / b) >>> 0;
    };
    readonly MODU = (a: number, b: number): number => {
        if (b === 0) this.falha('Divisão por zero (SIGFPE).', 'execucao');
        return (a % b) >>> 0;
    };
    readonly DIVL = (a: number, b: number): number => {
        if (b === 0) this.falha('Divisão por zero (SIGFPE).', 'execucao');
        return Math.trunc(a / b);
    };
    readonly MODL = (a: number, b: number): number => {
        if (b === 0) this.falha('Divisão por zero (SIGFPE).', 'execucao');
        return a % b;
    };
    readonly BITL = (op: string, a: number, b: number): number => {
        const x = BigInt(Math.trunc(a));
        const y = BigInt(Math.trunc(b));
        const r = op === '&' ? x & y : op === '|' ? x | y : op === '^' ? x ^ y : op === '<<' ? x << y : x >> y;
        return Number(BigInt.asIntN(64, r));
    };

    // ---------- pilha ----------
    entrarQuadro = (n: number, vars: number[]): number => {
        const novo = (this.sp - n - 16) & ~15;
        if (novo < this.pilhaMin) this.falha('Erro de memória (AddressSanitizer: stack-overflow): a pilha acabou. Uma recursão funda demais usa memória a cada chamada; troque por um laço.');
        this.sp = novo;
        this.SH.fill(0, novo, novo + n);
        for (let i = 0; i < vars.length; i += 2) {
            this.SH.fill(1, novo + vars[i], novo + vars[i] + vars[i + 1]);
            this.U8.fill(MARCA_NOVO, novo + vars[i], novo + vars[i] + vars[i + 1]);
        }
        return novo;
    };
    sairQuadro = (base: number, n: number): void => {
        this.SH.fill(0, base, base + n);
        this.sp = (base + n + 16 + 15) & ~15;
        if (this.sp > this.limite) this.sp = this.limite;
    };

    /** Copia `n` bytes (atribuição de struct), conferindo origem e destino. */
    copiar(dst: number, src: number, n: number): number {
        if (n > 0) {
            this.LU8(src);
            this.LU8(src + n - 1);
            this.S8(dst, this.U8[dst]);
            this.S8(dst + n - 1, this.U8[dst + n - 1]);
            this.U8.copyWithin(dst, src, src + n);
        }
        return dst;
    }
    zerar(dst: number, n: number): number {
        if (n > 0) {
            this.S8(dst, 0);
            this.S8(dst + n - 1, 0);
            this.U8.fill(0, dst, dst + n);
        }
        return dst;
    }

    // ---------- áreas fixas ----------
    /** Reserva memória fixa (dados globais, textos, área do corretor). `soLeitura` para textos entre aspas. */
    reservarEstatico(n: number, soLeitura = false, global = false): number {
        const a = (this.estaticoFim + 15) & ~15;
        const fim = a + Math.max(n, 1);
        if (this.heapIni !== 0 && fim + 16 > this.heapIni) this.falha('Memória estática esgotada.', 'execucao');
        this.estaticoFim = fim + 8;
        this.SH.fill(soLeitura ? 3 : 1, a, a + n);
        if (global) this.zonasGlobais.push([a, a + n]);
        return a;
    }

    /** Zera os dados globais (entre um teste e outro). */
    zerarGlobais(): void {
        for (const [a, b] of this.zonasGlobais) this.U8.fill(0, a, b);
    }

    /** Depois de reservar dados estáticos e antes do primeiro malloc: fixa onde o monte começa. */
    iniciarMonte(): void {
        // Folga para os textos que o corretor põe na memória durante os testes (zerada a cada reinício).
        this.estaticoBase = this.estaticoFim;
        this.heapIni = (this.estaticoFim + 4 * 1024 * 1024 + 4095) & ~4095;
        this.heapPtr = this.heapIni;
        this.heapFim = this.pilhaMin - 4096;
        this.usadoAteAgora = this.heapIni;
    }

    /** Espaço do corretor (estruturas de teste): válido, fora da conta do malloc. Pode ser chamado depois do monte. */
    reservarDoTeste(n: number): number {
        // Vem do monte, para não brigar com o tamanho dos dados estáticos, mas não é contado nem pode ser liberado.
        const tam = (n + 7) & ~7;
        const a = this.heapPtr + 8;
        if (a + tam + 8 > this.heapFim) this.falha('O corretor ficou sem memória para montar o teste.', 'execucao');
        this.heapPtr = a + tam + 8;
        this.SH.fill(1, a, a + n);
        this.usadoAteAgora = Math.max(this.usadoAteAgora, this.heapPtr);
        return a;
    }

    // ---------- malloc e companhia ----------
    falharNa(funcao: 'malloc' | 'calloc' | 'realloc', n: number): void {
        this.falhas[funcao].add(n);
    }
    limparFalhas(): void {
        this.falhas.malloc.clear();
        this.falhas.calloc.clear();
        this.falhas.realloc.clear();
    }
    zerarContadores(): void {
        this.chamadas = { malloc: 0, calloc: 0, realloc: 0, free: 0, freeNulo: 0 };
    }

    private criarBloco(n: number, zerar: boolean): number {
        const tam = (n + 7) & ~7;
        const a = this.heapPtr + 8;
        if (n > 0x7fffffff || a + tam + 8 > this.heapFim) return 0;
        this.heapPtr = a + tam + 8;
        this.usadoAteAgora = Math.max(this.usadoAteAgora, this.heapPtr);
        this.SH.fill(1, a, a + n);
        this.U8.fill(zerar ? 0 : MARCA_NOVO, a, a + n);
        this.blocos.set(a, { tam: n, vivo: true });
        this.vivos++;
        this.bytesVivos += n;
        return a;
    }

    /** Bloco do monte criado pelo corretor: conta como vivo, mas não entra nas chamadas a malloc. */
    alocarDoTeste(n: number): number {
        const a = this.criarBloco(n, true);
        if (a === 0) this.falha('O corretor ficou sem memória para montar o teste.', 'execucao');
        return a;
    }

    /** malloc do programa do jogador (conta e pode falhar de propósito). */
    malloc = (n: number): number => {
        this.chamadas.malloc++;
        if (this.falhas.malloc.has(this.chamadas.malloc)) return 0;
        return this.criarBloco(n >>> 0, false);
    };
    calloc = (n: number, m: number): number => {
        this.chamadas.calloc++;
        if (this.falhas.calloc.has(this.chamadas.calloc)) return 0;
        const total = (n >>> 0) * (m >>> 0);
        if (total > 0xffffffff) return 0;
        return this.criarBloco(total, true);
    };
    realloc = (p: number, n: number): number => {
        this.chamadas.realloc++;
        n = n >>> 0;
        if (p === 0) {
            if (this.falhas.realloc.has(this.chamadas.realloc)) return 0;
            return this.criarBloco(n, false);
        }
        const b = this.blocos.get(p);
        if (!b) this.falha(`Erro de memória (AddressSanitizer: attempting realloc on address which was not malloc()-ed): ${this.hex(p)}.`);
        if (!b.vivo) this.falha(`Erro de memória (AddressSanitizer: heap-use-after-free): realloc de um bloco que já foi liberado (${this.hex(p)}).`);
        if (n === 0) {
            this.liberarBloco(p, b);
            return 0;
        }
        if (this.falhas.realloc.has(this.chamadas.realloc)) return 0;
        const novo = this.criarBloco(n, false);
        if (novo === 0) return 0;
        this.U8.copyWithin(novo, p, p + Math.min(b.tam, n));
        this.liberarBloco(p, b);
        return novo;
    };
    free = (p: number): number => {
        if (p === 0) {
            this.chamadas.freeNulo++;
            return 0;
        }
        this.chamadas.free++;
        const b = this.blocos.get(p);
        if (!b) this.falha(`Erro de memória (AddressSanitizer: attempting free on address which was not malloc()-ed): ${this.hex(p)}. Só se pode dar free no que veio de malloc, calloc ou realloc, e no início do bloco.`);
        if (!b.vivo) this.falha(`Erro de memória (AddressSanitizer: attempting double-free): o bloco ${this.hex(p)} já tinha sido liberado.`);
        this.liberarBloco(p, b);
        return 0;
    };
    private liberarBloco(p: number, b: Bloco): void {
        b.vivo = false;
        this.vivos--;
        this.bytesVivos -= b.tam;
        this.SH.fill(2, p, p + b.tam);
        this.U8.fill(MARCA_LIBERADO, p, p + b.tam);
    }

    // ---------- texto ----------
    guardarTexto(bytes: number[]): number {
        const a = this.reservarEstatico(bytes.length + 1, true);
        this.U8.set(bytes, a);
        this.U8[a + bytes.length] = 0;
        return a;
    }

    /** Lê uma string C (até o byte 0) e decodifica como UTF-8. Cada byte é checado. */
    lerString(a: number, max = 1 << 24): string {
        const bytes: number[] = [];
        for (let i = 0; i < max; i++) {
            const b = this.LU8(a + i);
            if (b === 0) return new TextDecoder().decode(new Uint8Array(bytes));
            bytes.push(b);
        }
        this.falha('Texto sem o byte 0 final (falta o \\0): a leitura passou de todos os limites.');
    }

    /** Escreve texto C (com o \0) na memória do programa; usado pelo corretor. */
    escreverString(a: number, texto: string): void {
        const bytes = new TextEncoder().encode(texto);
        for (let i = 0; i < bytes.length; i++) this.S8(a + i, bytes[i]);
        this.S8(a + bytes.length, 0);
    }

    /** Um texto novo no monte, como se o corretor tivesse chamado malloc (conta como bloco vivo). */
    textoNoMonte(texto: string): number {
        const bytes = new TextEncoder().encode(texto);
        const a = this.criarBloco(bytes.length + 1, true);
        if (a === 0) this.falha('Sem memória para montar o teste.', 'execucao');
        this.U8.set(bytes, a);
        return a;
    }

    // ---------- saída ----------
    escrever(texto: string): void {
        this.saidaTam += texto.length;
        if (this.saidaTam > TAM_SAIDA_MAX) this.falha('O programa imprimiu demais (mais de 4 MB) e foi interrompido.', 'execucao');
        this.saida.push(texto);
    }
    lerSaida(): string {
        return this.saida.join('');
    }
    limparSaida(): void {
        this.saida = [];
        this.saidaTam = 0;
    }

    // ---------- funções do programa ----------
    chamarPonteiro(p: number): (...a: number[]) => number {
        const f = this.funcoes[p - BASE_FUNCOES];
        if (p < BASE_FUNCOES || !f) this.falha(`Erro de memória (AddressSanitizer: SEGV on unknown address ${this.hex(p)}): chamou um ponteiro de função inválido.`);
        return f;
    }

    proximoAleatorio(): number {
        this.semente = (Math.imul(this.semente, 1103515245) + 12345) >>> 0;
        return (this.semente >>> 16) & 0x7fff;
    }
    semear(s: number): void {
        this.semente = s >>> 0;
    }

    // ---------- reinício entre testes ----------
    reiniciarMonte(): void {
        this.SH.fill(0, this.estaticoBase, this.estaticoFim);
        this.U8.fill(0, this.estaticoBase, this.estaticoFim);
        this.estaticoFim = this.estaticoBase;
        this.SH.fill(0, this.heapIni, this.usadoAteAgora);
        this.U8.fill(0, this.heapIni, this.usadoAteAgora);
        this.heapPtr = this.heapIni;
        this.usadoAteAgora = this.heapIni;
        this.blocos.clear();
        this.vivos = 0;
        this.bytesVivos = 0;
        this.zerarContadores();
        this.limparFalhas();
        this.vigiar(0, 0);
        this.limparSaida();
        this.sp = this.limite;
        this.semente = 1;
    }
}
