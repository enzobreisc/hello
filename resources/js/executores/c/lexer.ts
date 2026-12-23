import { ErroDeCompilacao } from './erros';

export type Token = { t: 'id' | 'num' | 'flt' | 'str' | 'chr' | 'op' | 'eof'; v: string; n: number; sufixo: string; linha: number };

const OPERADORES = ['<<=', '>>=', '...', '++', '--', '->', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '^=', '|='];

/** Cabeçalhos que o jogo já inclui sozinho: o código de 1989 pode ou não escrevê-los. */
const CABECALHOS = new Set(['stdio.h', 'stdlib.h', 'string.h', 'ctype.h', 'limits.h', 'stddef.h', 'assert.h', 'math.h', 'stdarg.h', 'errno.h', 'time.h']);

/** Macros do jogo. Cada uma vira texto C, expandido pelo mesmo mecanismo das macros do jogador. */
const MACROS_PADRAO: Record<string, string> = {
    NULL: '((void *)0)',
    INT_MAX: '2147483647',
    INT_MIN: '(-2147483647 - 1)',
    UINT_MAX: '4294967295u',
    LONG_MAX: '2147483647',
    LONG_MIN: '(-2147483647 - 1)',
    ULONG_MAX: '4294967295u',
    SHRT_MAX: '32767',
    SHRT_MIN: '(-32768)',
    USHRT_MAX: '65535',
    CHAR_BIT: '8',
    CHAR_MAX: '127',
    CHAR_MIN: '(-128)',
    UCHAR_MAX: '255',
    SCHAR_MAX: '127',
    SCHAR_MIN: '(-128)',
    SIZE_MAX: '4294967295u',
    EOF: '(-1)',
    RAND_MAX: '32767',
    EXIT_SUCCESS: '0',
    EXIT_FAILURE: '1',
    stdin: '((void *)0)',
    stdout: '((void *)1)',
    stderr: '((void *)2)',
    BUFSIZ: '512',
    M_PI: '3.14159265358979323846',
    true: '1',
    false: '0',
};

function tirarComentarios(src: string): string {
    let saida = '';
    let i = 0;
    const n = src.length;
    while (i < n) {
        const c = src[i];
        if (c === '"' || c === "'") {
            const aspa = c;
            saida += c;
            i++;
            while (i < n && src[i] !== aspa && src[i] !== '\n') {
                if (src[i] === '\\' && i + 1 < n) {
                    saida += src[i++];
                }
                saida += src[i++];
            }
            if (i < n && src[i] === aspa) saida += src[i++];
        } else if (c === '/' && src[i + 1] === '*') {
            const fim = src.indexOf('*/', i + 2);
            const corpo = fim < 0 ? src.slice(i) : src.slice(i, fim + 2);
            saida += ' ' + corpo.replace(/[^\n]/g, '');
            i += corpo.length;
        } else if (c === '/' && src[i + 1] === '/') {
            while (i < n && src[i] !== '\n') i++;
        } else {
            saida += c;
            i++;
        }
    }
    return saida;
}

const ESCAPES: Record<string, number> = { n: 10, t: 9, r: 13, '0': 0, a: 7, b: 8, f: 12, v: 11, '\\': 92, "'": 39, '"': 34, '?': 63 };

/** Lê um escape a partir de s[i] (logo depois da barra). Devolve o byte e quantos caracteres consumiu. */
function lerEscape(s: string, i: number, linha: number): [number, number] {
    const c = s[i];
    if (c === 'x') {
        let j = i + 1;
        let v = 0;
        while (j < s.length && /[0-9a-fA-F]/.test(s[j])) v = v * 16 + parseInt(s[j++], 16);
        if (j === i + 1) throw new ErroDeCompilacao('escape \\x sem dígitos', linha);
        return [v & 255, j - i];
    }
    if (c >= '0' && c <= '7') {
        let j = i;
        let v = 0;
        while (j < s.length && j < i + 3 && s[j] >= '0' && s[j] <= '7') v = v * 8 + (s.charCodeAt(j++) - 48);
        return [v & 255, j - i];
    }
    if (c in ESCAPES) return [ESCAPES[c], 1];
    return [c.charCodeAt(0), 1];
}

/** Os bytes de um texto UTF-8 (o editor é UTF-8; o programa C enxerga bytes). */
export function bytesDe(texto: string): number[] {
    return Array.from(new TextEncoder().encode(texto));
}

export function lexar(linhaTexto: string, linha: number, destino: Token[]): void {
    const s = linhaTexto;
    let i = 0;
    const n = s.length;
    while (i < n) {
        const c = s[i];
        if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v') {
            i++;
            continue;
        }
        if (/[A-Za-z_]/.test(c)) {
            let j = i + 1;
            while (j < n && /[A-Za-z0-9_]/.test(s[j])) j++;
            destino.push({ t: 'id', v: s.slice(i, j), n: 0, sufixo: '', linha });
            i = j;
            continue;
        }
        if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(s[i + 1] ?? ''))) {
            let j = i;
            let ehFloat = false;
            let valor: number;
            if (c === '0' && (s[i + 1] === 'x' || s[i + 1] === 'X')) {
                j = i + 2;
                while (j < n && /[0-9a-fA-F]/.test(s[j])) j++;
                valor = parseInt(s.slice(i + 2, j), 16);
            } else {
                while (j < n && /[0-9]/.test(s[j])) j++;
                if (s[j] === '.') {
                    ehFloat = true;
                    j++;
                    while (j < n && /[0-9]/.test(s[j])) j++;
                }
                if ((s[j] === 'e' || s[j] === 'E') && /[0-9+-]/.test(s[j + 1] ?? '')) {
                    ehFloat = true;
                    j++;
                    if (s[j] === '+' || s[j] === '-') j++;
                    while (j < n && /[0-9]/.test(s[j])) j++;
                }
                const texto = s.slice(i, j);
                if (ehFloat) valor = parseFloat(texto);
                else if (texto.length > 1 && texto[0] === '0') valor = parseInt(texto, 8);
                else valor = parseInt(texto, 10);
            }
            let k = j;
            while (k < n && /[uUlLfF]/.test(s[k])) k++;
            const sufixo = s.slice(j, k).toLowerCase();
            if (Number.isNaN(valor)) throw new ErroDeCompilacao(`número inválido '${s.slice(i, k)}'`, linha);
            destino.push({ t: ehFloat ? 'flt' : 'num', v: s.slice(i, k), n: valor, sufixo, linha });
            i = k;
            continue;
        }
        if (c === '"') {
            const bytes: number[] = [];
            let j = i + 1;
            let fechou = false;
            while (j < n) {
                if (s[j] === '"') {
                    fechou = true;
                    j++;
                    break;
                }
                if (s[j] === '\\') {
                    const [b, usados] = lerEscape(s, j + 1, linha);
                    bytes.push(b);
                    j += 1 + usados;
                } else {
                    const cp = s.codePointAt(j) as number;
                    const ch = String.fromCodePoint(cp);
                    bytes.push(...bytesDe(ch));
                    j += ch.length;
                }
            }
            if (!fechou) throw new ErroDeCompilacao('texto entre aspas sem fechar', linha);
            destino.push({ t: 'str', v: bytes.join(','), n: bytes.length, sufixo: '', linha });
            i = j;
            continue;
        }
        if (c === "'") {
            let j = i + 1;
            let valor = 0;
            let qtd = 0;
            while (j < n && s[j] !== "'") {
                if (s[j] === '\\') {
                    const [b, usados] = lerEscape(s, j + 1, linha);
                    valor = qtd === 0 ? b : valor * 256 + b;
                    j += 1 + usados;
                } else {
                    const cp = s.codePointAt(j) as number;
                    const ch = String.fromCodePoint(cp);
                    const bs = bytesDe(ch);
                    valor = bs[0];
                    j += ch.length;
                }
                qtd++;
            }
            if (s[j] !== "'" || qtd === 0) throw new ErroDeCompilacao("constante de caractere inválida", linha);
            destino.push({ t: 'chr', v: s.slice(i, j + 1), n: qtd === 1 && valor > 127 ? valor - 256 : valor, sufixo: '', linha });
            i = j + 1;
            continue;
        }
        const tres = s.slice(i, i + 3);
        const dois = s.slice(i, i + 2);
        if (OPERADORES.includes(tres)) {
            destino.push({ t: 'op', v: tres, n: 0, sufixo: '', linha });
            i += 3;
        } else if (OPERADORES.includes(dois)) {
            destino.push({ t: 'op', v: dois, n: 0, sufixo: '', linha });
            i += 2;
        } else if ('+-*/%&|^~!<>=?:;,.(){}[]#'.includes(c)) {
            destino.push({ t: 'op', v: c, n: 0, sufixo: '', linha });
            i++;
        } else {
            throw new ErroDeCompilacao(`caractere inesperado '${c}'`, linha);
        }
    }
}

interface Macro {
    params: string[] | null;
    corpo: Token[];
}

/** Pré-processador mínimo: #include dos cabeçalhos do jogo, #define (com e sem argumentos), #undef e #if/#ifdef. */
export function preprocessar(fonte: string): Token[] {
    const texto = tirarComentarios(fonte.replace(/\r\n?/g, '\n'));
    const linhasBrutas = texto.split('\n');
    const macros = new Map<string, Macro>();
    for (const [nome, corpo] of Object.entries(MACROS_PADRAO)) {
        const toks: Token[] = [];
        lexar(corpo, 0, toks);
        macros.set(nome, { params: null, corpo: toks });
    }

    const saida: Token[] = [];
    // Pilha de condicionais: [ativo agora, algum ramo já foi tomado, pai ativo].
    const pilha: Array<{ ativo: boolean; tomado: boolean; pai: boolean }> = [];
    const ativo = () => pilha.every((p) => p.ativo);

    for (let idx = 0; idx < linhasBrutas.length; idx++) {
        let linha = linhasBrutas[idx];
        const numero = idx + 1;
        let extras = 0;
        while (linha.endsWith('\\') && idx + 1 < linhasBrutas.length) {
            linha = linha.slice(0, -1) + ' ' + linhasBrutas[++idx];
            extras++;
        }
        void extras;
        const m = /^\s*#\s*(\w*)\s*(.*)$/.exec(linha);
        if (m) {
            const [, diretiva, resto] = m;
            if (diretiva === 'ifdef' || diretiva === 'ifndef') {
                const def = macros.has(resto.trim());
                const cond = diretiva === 'ifdef' ? def : !def;
                pilha.push({ ativo: cond, tomado: cond, pai: ativo() });
            } else if (diretiva === 'if') {
                const v = avaliarCondicao(resto, macros);
                pilha.push({ ativo: v, tomado: v, pai: ativo() });
            } else if (diretiva === 'elif') {
                const topo = pilha[pilha.length - 1];
                if (!topo) throw new ErroDeCompilacao('#elif sem #if', numero);
                const v = !topo.tomado && avaliarCondicao(resto, macros);
                topo.ativo = v;
                topo.tomado = topo.tomado || v;
            } else if (diretiva === 'else') {
                const topo = pilha[pilha.length - 1];
                if (!topo) throw new ErroDeCompilacao('#else sem #if', numero);
                topo.ativo = !topo.tomado;
                topo.tomado = true;
            } else if (diretiva === 'endif') {
                if (!pilha.pop()) throw new ErroDeCompilacao('#endif sem #if', numero);
            } else if (!ativo()) {
                // Dentro de um ramo desligado: o resto das diretivas não vale.
            } else if (diretiva === 'include') {
                const inc = /^[<"]([^>"]+)[>"]/.exec(resto.trim());
                if (!inc || !CABECALHOS.has(inc[1])) {
                    throw new ErroDeCompilacao(`o cabeçalho ${resto.trim()} não existe neste jogo (use só stdio.h, stdlib.h, string.h, ctype.h, limits.h)`, numero);
                }
            } else if (diretiva === 'define') {
                const d = /^([A-Za-z_]\w*)(\(([^)]*)\))?\s*(.*)$/.exec(resto);
                if (!d) throw new ErroDeCompilacao('#define inválido', numero);
                const corpo: Token[] = [];
                lexar(d[4], numero, corpo);
                macros.set(d[1], { params: d[2] ? d[3].split(',').map((p) => p.trim()).filter((p) => p !== '') : null, corpo });
            } else if (diretiva === 'undef') {
                macros.delete(resto.trim());
            } else if (diretiva === 'error') {
                throw new ErroDeCompilacao(`#error ${resto}`, numero);
            } else if (diretiva === 'pragma' || diretiva === '') {
                // Ignorado.
            } else {
                throw new ErroDeCompilacao(`diretiva #${diretiva} não é suportada`, numero);
            }
            continue;
        }
        if (!ativo()) continue;
        const toks: Token[] = [];
        lexar(linha, numero, toks);
        expandir(toks, macros, saida, new Set(), numero);
    }
    if (pilha.length > 0) throw new ErroDeCompilacao('#if sem #endif', null);
    const ultimaLinha = linhasBrutas.length;
    saida.push({ t: 'eof', v: '', n: 0, sufixo: '', linha: ultimaLinha });
    return saida;
}

function avaliarCondicao(expr: string, macros: Map<string, Macro>): boolean {
    const t = expr.trim();
    if (t === '0') return false;
    if (t === '1') return true;
    const d = /^defined\s*\(?\s*(\w+)\s*\)?$/.exec(t);
    if (d) return macros.has(d[1]);
    const nd = /^!\s*defined\s*\(?\s*(\w+)\s*\)?$/.exec(t);
    if (nd) return !macros.has(nd[1]);
    const n = Number(t);
    if (!Number.isNaN(n)) return n !== 0;
    return false;
}

function expandir(entrada: Token[], macros: Map<string, Macro>, saida: Token[], escondidos: Set<string>, linha: number): void {
    for (let i = 0; i < entrada.length; i++) {
        const tk = entrada[i];
        if (tk.t !== 'id' || escondidos.has(tk.v) || !macros.has(tk.v)) {
            saida.push(tk.linha === 0 ? { ...tk, linha } : tk);
            continue;
        }
        const macro = macros.get(tk.v) as Macro;
        if (macro.params === null) {
            const novo = new Set(escondidos).add(tk.v);
            expandir(
                macro.corpo.map((x) => ({ ...x, linha: tk.linha || linha })),
                macros,
                saida,
                novo,
                tk.linha || linha,
            );
            continue;
        }
        // Macro com argumentos: só vale se vier um '(' logo depois.
        if (!(entrada[i + 1]?.t === 'op' && entrada[i + 1].v === '(')) {
            saida.push(tk);
            continue;
        }
        let j = i + 2;
        let prof = 1;
        const args: Token[][] = [[]];
        while (j < entrada.length && prof > 0) {
            const x = entrada[j];
            if (x.t === 'op' && x.v === '(') prof++;
            if (x.t === 'op' && x.v === ')') {
                prof--;
                if (prof === 0) break;
            }
            if (x.t === 'op' && x.v === ',' && prof === 1) args.push([]);
            else args[args.length - 1].push(x);
            j++;
        }
        if (prof !== 0) throw new ErroDeCompilacao(`macro ${tk.v}: faltou fechar o parêntese`, tk.linha);
        const corpo: Token[] = [];
        for (const x of macro.corpo) {
            const pos = x.t === 'id' ? macro.params.indexOf(x.v) : -1;
            if (pos >= 0) corpo.push({ t: 'op', v: '(', n: 0, sufixo: '', linha: tk.linha }, ...(args[pos] ?? []), { t: 'op', v: ')', n: 0, sufixo: '', linha: tk.linha });
            else corpo.push({ ...x, linha: tk.linha });
        }
        expandir(corpo, macros, saida, new Set(escondidos).add(tk.v), tk.linha);
        i = j;
    }
}
