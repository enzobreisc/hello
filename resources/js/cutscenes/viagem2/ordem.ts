// Ordem dos nós de docs/dialogos/viagem2.json (gerada a partir do arquivo; atualize se o roteiro mudar).
// O palco usa só para saber se um marco (ex.: 'o PC já ligou') já passou.
export const ORDEM: readonly string[] = [
    's01', 's02', 's03', 's04', 's05', 'esc1', 's07a', 's07b', 's07c', 's08',
    's09', 's10', 's11', 'c01', 'c02', 'c03', 'c04', 'c05', 'c06', 'c07',
    'c08', 'c09', 'c10', 'c11', 'c12', 'c13', 'c14', 'c15', 'c16', 'c17',
    'esc2', 'c19a', 'c19b', 'c19c', 'c20', 'c21', 'c22', 'c23', 'c24', 'c25',
    'c26', 'esc3', 'c28a', 'c28b', 'c28c', 'c29', 'c30', 'q1', 'q2', 'q3',
    'q4', 'fim',
];

/** Verdadeiro se o nó `no` vem depois de `marco` (ou é ele). */
export function passou(no: string | null, marco: string): boolean {
    // A bancada de dev marca eventos simulados como "c14#<hora>": o marco vale pelo nó de origem.
    const id = no?.split('#')[0] ?? null;
    return id !== null && ORDEM.includes(id) && ORDEM.indexOf(id) >= ORDEM.indexOf(marco);
}
