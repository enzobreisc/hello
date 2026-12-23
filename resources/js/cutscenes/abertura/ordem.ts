// Ordem dos nós de docs/dialogos/abertura.json (gerada a partir do arquivo; atualize se o roteiro mudar).
// O palco usa só para saber se um marco (ex.: 'o PC já ligou') já passou.
export const ORDEM: readonly string[] = [
    's01', 's03', 'esc1', 's08a', 's08c', 's09', 's12', 's15', 's19', 'c01',
    'c02', 'c09', 'c12', 'c14', 'c17', 'esc2', 'c21a', 'c21b', 'c21c', 'c23',
    'c26', 'c27', 'q1', 'fim',
];

/** Verdadeiro se o nó `no` vem depois de `marco` (ou é ele). */
export function passou(no: string | null, marco: string): boolean {
    // A bancada de dev marca eventos simulados como "c14#<hora>": o marco vale pelo nó de origem.
    const id = no?.split('#')[0] ?? null;
    return id !== null && ORDEM.includes(id) && ORDEM.indexOf(id) >= ORDEM.indexOf(marco);
}
