/** Análise estática do código do jogador: tira comentários e textos, conta linhas e procura palavras proibidas. */

/** Troca o conteúdo de comentários e textos por espaços (mantém as quebras de linha). */
export function semComentariosENomes(codigo: string, manterTextos = false): string {
    let saida = '';
    let i = 0;
    const n = codigo.length;
    while (i < n) {
        const c = codigo[i];
        const d = codigo[i + 1];
        if (c === '/' && d === '/') {
            while (i < n && codigo[i] !== '\n') i++;
        } else if (c === '/' && d === '*') {
            i += 2;
            while (i < n && !(codigo[i] === '*' && codigo[i + 1] === '/')) {
                saida += codigo[i] === '\n' ? '\n' : ' ';
                i++;
            }
            i += 2;
            saida += ' ';
        } else if (c === "'" || c === '"' || c === '`') {
            const aspa = c;
            let trecho = aspa;
            i++;
            while (i < n && codigo[i] !== aspa) {
                if (codigo[i] === '\\') {
                    trecho += codigo[i];
                    i++;
                }
                if (i < n) trecho += codigo[i];
                i++;
            }
            i++;
            // Texto entre crases pode carregar ${código}: nunca é apagado.
            saida += manterTextos || aspa === '`' ? trecho + aspa : aspa + trecho.slice(1).replace(/[^\n]/g, ' ') + aspa;
        } else {
            saida += c;
            i++;
        }
    }
    return saida;
}

/** Linhas com código: sem comentários e sem linhas em branco. */
export function contarLinhasDeCodigo(codigo: string): number {
    return semComentariosENomes(codigo, true)
        .split('\n')
        .filter((l) => l.trim() !== '').length;
}

/** A palavra import não vale em nenhuma forma (import() e import.meta abrem caminho para fora do Worker). */
export function usaImport(codigo: string): boolean {
    return /\bimport\b/.test(semComentariosENomes(codigo, false));
}

const ESCAPES_PROIBIDOS = /\b(importScripts|XMLHttpRequest|WebSocket|EventSource|SharedWorker|indexedDB|sendBeacon|postMessage)\b/;

/** Palavras que o executor nunca deixa passar, mesmo escondidas em texto. Devolve a primeira ou null. */
export function palavraDeEscape(codigo: string): string | null {
    const achou = ESCAPES_PROIBIDOS.exec(semComentariosENomes(codigo, false));
    return achou ? achou[1] : null;
}

/** Quais das funções proibidas (como `Promise.all` ou `innerHTML`) aparecem no código, fora de comentários e textos. */
export function proibidasNoTexto(codigo: string, proibidas: string[]): string[] {
    const limpo = semComentariosENomes(codigo, false);
    return proibidas.filter((nome) => {
        const partes = nome.split('.').map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        return new RegExp(`(^|[^\\w$])${partes.join('\\s*\\.\\s*')}(?![\\w$])`).test(limpo);
    });
}
