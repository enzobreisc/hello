// Ordem dos nós de docs/dialogos/abertura.json (gerada a partir do arquivo; atualize se o roteiro mudar).
// O palco usa só para saber se um marco (ex.: 'o PC já ligou') já passou.
export const ORDEM: readonly string[] = [
    's01', 's02', 's03', 's04', 's05', 's06', 'esc1', 's08a', 's08b', 's08c',
    's09', 's10', 's11', 's12', 's13', 's14', 's15', 's16', 's17', 's18',
    's19', 'c01', 'c02', 'c03', 'c04', 'c05', 'c06', 'c07', 'c08', 'c09',
    'c10', 'c11', 'c11b', 'c11c', 'c12', 'c13', 'c14', 'c15', 'c16', 'c17',
    'c18', 'c19', 'c19b', 'c19c', 'c19d', 'esc2', 'c21a', 'c21b', 'c21c', 'c22',
    'c23', 'c24', 'c25', 'c26', 'c27', 'esc3', 'c29a', 'c29b', 'c29c', 'c30',
    'q1', 'q2', 'q3', 'fim',
];

/** Verdadeiro se o nó `no` vem depois de `marco` (ou é ele). */
export function passou(no: string | null, marco: string): boolean {
    // A bancada de dev marca eventos simulados como "c14#<hora>": o marco vale pelo nó de origem.
    const id = no?.split('#')[0] ?? null;
    return id !== null && ORDEM.includes(id) && ORDEM.indexOf(id) >= ORDEM.indexOf(marco);
}
