/**
 * Leitor de código das linguagens "de chaves" (C, PHP e JavaScript) para o realce do editor.
 * Lê o texto inteiro de uma vez, então comentário de várias linhas, string que atravessa linhas e PHP
 * misturado com HTML saem certos. Não depende do CodeMirror: é texto entra, lista de pedaços sai.
 * Código incompleto (aspas abertas, comentário sem fim) nunca quebra: o pedaço vai até onde der.
 */

export type ClasseDeCodigo = 'comentario' | 'texto' | 'numero' | 'palavra' | 'funcao' | 'tipo' | 'preproc' | 'variavel';

export interface PedacoDeCodigo {
    de: number;
    ate: number;
    classe: ClasseDeCodigo;
}

export type LinguagemDeChaves = 'c' | 'php' | 'js';

interface Regras {
    palavras: Set<string>;
    tipos: Set<string>;
    /** Palavras depois das quais o próximo nome é um tipo (`struct Vetor`). */
    introduzTipo: Set<string>;
    /** Palavras reservadas sem diferença entre maiúscula e minúscula (PHP). */
    semCaixa: boolean;
    dolar: boolean;
    crase: boolean;
    cerquilhaComentario: boolean;
    diretivas: boolean;
    /** Aspas duplas aceitam `$variavel` por dentro. */
    interpola: boolean;
    /** Texto entre aspas pode atravessar linhas. */
    textoMultilinha: boolean;
}

const conjunto = (texto: string): Set<string> => new Set(texto.split(' '));

const REGRAS: Record<LinguagemDeChaves, Regras> = {
    c: {
        palavras: conjunto(
            'auto break case const continue default do else enum extern for goto if inline register restrict return sizeof static struct switch typedef union volatile while NULL true false',
        ),
        tipos: conjunto('char double float int long short signed unsigned void bool size_t FILE ssize_t uint8_t uint16_t uint32_t int8_t int16_t int32_t'),
        introduzTipo: conjunto('struct enum union'),
        semCaixa: false,
        dolar: false,
        crase: false,
        cerquilhaComentario: false,
        diretivas: true,
        interpola: false,
        textoMultilinha: false,
    },
    php: {
        palavras: conjunto(
            'abstract and as break callable case catch class clone const continue declare default do echo else elseif empty enddeclare endfor endforeach endif endswitch endwhile extends final finally fn for foreach function global goto if implements include include_once instanceof insteadof interface isset list match namespace new or print private protected public readonly require require_once return static switch throw trait try unset use var while xor yield null true false self parent',
        ),
        tipos: conjunto('int float string bool array object mixed void iterable never'),
        introduzTipo: conjunto('class interface trait extends implements new instanceof'),
        semCaixa: true,
        dolar: true,
        crase: false,
        cerquilhaComentario: true,
        diretivas: false,
        interpola: true,
        textoMultilinha: true,
    },
    js: {
        palavras: conjunto(
            'async await break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof let new of return static super switch this throw try typeof var void while with yield null true false undefined NaN',
        ),
        tipos: new Set(),
        introduzTipo: conjunto('class extends new'),
        semCaixa: false,
        dolar: false,
        crase: true,
        cerquilhaComentario: false,
        diretivas: false,
        interpola: false,
        textoMultilinha: false,
    },
};

const INICIO_DE_NOME = /[A-Za-z_À-￿]/;
const MEIO_DE_NOME = /[A-Za-z0-9_À-￿]/;
const DIGITO = /[0-9]/;

function fimDaLinha(t: string, i: number): number {
    const n = t.indexOf('\n', i);
    return n < 0 ? t.length : n;
}

/** Fim de um texto entre aspas que começa em `i` (na própria aspa). Devolve o índice depois da aspa final. */
function fimDoTexto(t: string, i: number, aspa: string, multilinha: boolean): number {
    let j = i + 1;
    while (j < t.length) {
        const c = t[j];
        if (c === '\\') {
            j += 2;
            continue;
        }
        if (c === aspa) {
            return j + 1;
        }
        if (c === '\n' && !multilinha) {
            return j;
        }
        j++;
    }
    return t.length;
}

function numeroEm(t: string, i: number): number {
    let j = i;
    if (t[j] === '0' && /[xX]/.test(t[j + 1] ?? '')) {
        j += 2;
        while (j < t.length && /[0-9a-fA-F_]/.test(t[j])) j++;
    } else if (t[j] === '0' && /[bB]/.test(t[j + 1] ?? '')) {
        j += 2;
        while (j < t.length && /[01_]/.test(t[j])) j++;
    } else {
        while (j < t.length && /[0-9_]/.test(t[j])) j++;
        if (t[j] === '.' && DIGITO.test(t[j + 1] ?? '')) {
            j++;
            while (j < t.length && /[0-9_]/.test(t[j])) j++;
        }
        if (/[eE]/.test(t[j] ?? '') && (DIGITO.test(t[j + 1] ?? '') || (/[+-]/.test(t[j + 1] ?? '') && DIGITO.test(t[j + 2] ?? '')))) {
            j += 2;
            while (j < t.length && DIGITO.test(t[j])) j++;
        }
    }
    // Sufixos de C (`10UL`, `1.5f`) e de JS (`10n`).
    while (j < t.length && /[uUlLfFn]/.test(t[j])) j++;
    return j;
}

/** Texto entre aspas duplas do PHP: o texto é uma coisa, o `$nome` por dentro é outra. */
function textoInterpolado(t: string, de: number, ate: number, saida: PedacoDeCodigo[]): void {
    let ini = de;
    const re = /\$[A-Za-z_][A-Za-z0-9_]*/g;
    const corpo = t.slice(de, ate);
    for (let m = re.exec(corpo); m !== null; m = re.exec(corpo)) {
        // `\$` é um cifrão de verdade, sem variável.
        if (m.index > 0 && corpo[m.index - 1] === '\\') continue;
        const a = de + m.index;
        if (a > ini) saida.push({ de: ini, ate: a, classe: 'texto' });
        saida.push({ de: a, ate: a + m[0].length, classe: 'variavel' });
        ini = a + m[0].length;
    }
    if (ate > ini) saida.push({ de: ini, ate, classe: 'texto' });
}

/** Lê código da linguagem a partir de `i` até o fim, ou até `?>` no PHP. Devolve onde parou. */
function lerCodigo(t: string, inicio: number, r: Regras, php: boolean, saida: PedacoDeCodigo[]): number {
    let i = inicio;
    let depoisDeIntroduz = false;
    let inicioDeLinha = true;
    while (i < t.length) {
        const c = t[i];
        if (c === '\n') {
            inicioDeLinha = true;
            i++;
            continue;
        }
        if (c === ' ' || c === '\t' || c === '\r') {
            i++;
            continue;
        }
        const noInicioDaLinha = inicioDeLinha;
        inicioDeLinha = false;

        if (php && c === '?' && t[i + 1] === '>') {
            return i;
        }
        if (c === '/' && t[i + 1] === '/') {
            let fim = fimDaLinha(t, i);
            if (php) {
                const fecha = t.indexOf('?>', i);
                if (fecha >= 0 && fecha < fim) fim = fecha;
            }
            saida.push({ de: i, ate: fim, classe: 'comentario' });
            i = fim;
            continue;
        }
        if (c === '#' && r.cerquilhaComentario && t[i + 1] !== '[') {
            let fim = fimDaLinha(t, i);
            const fecha = t.indexOf('?>', i);
            if (fecha >= 0 && fecha < fim) fim = fecha;
            saida.push({ de: i, ate: fim, classe: 'comentario' });
            i = fim;
            continue;
        }
        if (c === '/' && t[i + 1] === '*') {
            const fecha = t.indexOf('*/', i + 2);
            const fim = fecha < 0 ? t.length : fecha + 2;
            saida.push({ de: i, ate: fim, classe: 'comentario' });
            i = fim;
            continue;
        }
        if (c === '#' && r.diretivas && noInicioDaLinha) {
            // `#include <stdio.h>`: a linha toda (com `\` no fim, a diretiva continua), menos um comentário no rabo.
            let fim = i;
            for (;;) {
                fim = fimDaLinha(t, fim);
                if (t[fim - 1] === '\\' && fim < t.length) fim++;
                else break;
            }
            const rabo = t.slice(i, fim).search(/\/\/|\/\*/);
            if (rabo >= 0) fim = i + rabo;
            saida.push({ de: i, ate: fim, classe: 'preproc' });
            i = fim;
            continue;
        }
        if (c === '"' || c === "'" || (c === '`' && r.crase)) {
            const fim = fimDoTexto(t, i, c, r.textoMultilinha || c === '`');
            if (c === '"' && r.interpola) textoInterpolado(t, i, fim, saida);
            else saida.push({ de: i, ate: fim, classe: 'texto' });
            i = fim;
            continue;
        }
        if (r.dolar && c === '$' && INICIO_DE_NOME.test(t[i + 1] ?? '')) {
            let j = i + 2;
            while (j < t.length && MEIO_DE_NOME.test(t[j])) j++;
            saida.push({ de: i, ate: j, classe: 'variavel' });
            i = j;
            depoisDeIntroduz = false;
            continue;
        }
        if (DIGITO.test(c) || (c === '.' && DIGITO.test(t[i + 1] ?? ''))) {
            const fim = numeroEm(t, c === '.' ? i + 1 : i);
            saida.push({ de: i, ate: fim, classe: 'numero' });
            i = fim;
            depoisDeIntroduz = false;
            continue;
        }
        if (INICIO_DE_NOME.test(c)) {
            let j = i + 1;
            while (j < t.length && MEIO_DE_NOME.test(t[j])) j++;
            const nome = t.slice(i, j);
            const chave = r.semCaixa ? nome.toLowerCase() : nome;
            // `->nome` e `::nome` em PHP, `.nome` em JS: é membro, não palavra reservada.
            const anterior = t[i - 1] === '>' && t[i - 2] === '-' ? '->' : t[i - 1] === '.' ? '.' : t[i - 1] === ':' && t[i - 2] === ':' ? '::' : '';
            let resto = j;
            while (t[resto] === ' ' || t[resto] === '\t') resto++;
            const chamada = t[resto] === '(';
            if (anterior === '' && r.palavras.has(chave)) {
                saida.push({ de: i, ate: j, classe: 'palavra' });
                depoisDeIntroduz = r.introduzTipo.has(chave);
            } else if (anterior === '' && r.tipos.has(chave)) {
                saida.push({ de: i, ate: j, classe: 'tipo' });
                depoisDeIntroduz = false;
            } else if (depoisDeIntroduz && anterior === '') {
                saida.push({ de: i, ate: j, classe: 'tipo' });
                depoisDeIntroduz = false;
            } else if (chamada) {
                saida.push({ de: i, ate: j, classe: 'funcao' });
                depoisDeIntroduz = false;
            } else {
                depoisDeIntroduz = false;
            }
            i = j;
            continue;
        }
        depoisDeIntroduz = false;
        i++;
    }
    return t.length;
}

/** HTML de fora do `<?php ... ?>`: só o que ajuda a ler (etiquetas, valores entre aspas e comentários). */
function lerHtml(t: string, inicio: number, saida: PedacoDeCodigo[]): number {
    let i = inicio;
    while (i < t.length) {
        const abre = t.indexOf('<', i);
        if (abre < 0) return t.length;
        if (t.startsWith('<?', abre)) return abre;
        if (t.startsWith('<!--', abre)) {
            const fecha = t.indexOf('-->', abre + 4);
            const fim = fecha < 0 ? t.length : fecha + 3;
            saida.push({ de: abre, ate: fim, classe: 'comentario' });
            i = fim;
            continue;
        }
        const nome = /^<\/?[A-Za-z!][A-Za-z0-9:-]*/.exec(t.slice(abre, abre + 64));
        if (!nome) {
            i = abre + 1;
            continue;
        }
        saida.push({ de: abre, ate: abre + nome[0].length, classe: 'palavra' });
        i = abre + nome[0].length;
        // Dentro da etiqueta: atributos, valores e o `>` que fecha.
        while (i < t.length && t[i] !== '>') {
            if (t.startsWith('<?', i)) return i;
            const c = t[i];
            if (c === '"' || c === "'") {
                const fim = fimDoTexto(t, i, c, true);
                saida.push({ de: i, ate: fim, classe: 'texto' });
                i = fim;
                continue;
            }
            if (INICIO_DE_NOME.test(c)) {
                let j = i + 1;
                while (j < t.length && /[A-Za-z0-9_:-]/.test(t[j])) j++;
                saida.push({ de: i, ate: j, classe: 'tipo' });
                i = j;
                continue;
            }
            i++;
        }
    }
    return t.length;
}

function lerPhp(t: string, saida: PedacoDeCodigo[]): void {
    const r = REGRAS.php;
    let i = lerHtml(t, 0, saida);
    while (i < t.length) {
        // Aqui `t[i..]` começa com `<?`: `<?php`, `<?=` ou `<?` solto.
        const abertura = /^<\?(php\b|=)?/i.exec(t.slice(i, i + 8));
        const fimAbertura = i + (abertura ? abertura[0].length : 2);
        saida.push({ de: i, ate: fimAbertura, classe: 'preproc' });
        const fecha = lerCodigo(t, fimAbertura, r, true, saida);
        if (fecha >= t.length) return;
        saida.push({ de: fecha, ate: fecha + 2, classe: 'preproc' });
        i = lerHtml(t, fecha + 2, saida);
    }
}

/** Lê o texto inteiro e devolve os pedaços coloridos, em ordem e sem sobreposição. */
export function escanear(linguagem: LinguagemDeChaves, texto: string): PedacoDeCodigo[] {
    const saida: PedacoDeCodigo[] = [];
    if (linguagem === 'php') {
        lerPhp(texto, saida);
    } else {
        lerCodigo(texto, 0, REGRAS[linguagem], false, saida);
    }
    return saida;
}
