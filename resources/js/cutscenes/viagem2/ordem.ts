// Ordem dos nós de docs/dialogos/viagem2.json (gerada a partir do arquivo; atualize se o roteiro mudar).
// O palco usa só para saber se um marco (ex.: 'o PC já ligou') já passou.
export const ORDEM: readonly string[] = [
    's01', 's02', 's03', 'esc1', 's07a', 's07c', 's08', 's09', 's11', 'c01',
    'c02', 'c03', 'c06', 'c09', 'c10', 'c20', 'c23', 'c24', 'c25', 'c30',
    'c29', 'q1', 'q4', 'fim',
];

/** Verdadeiro se o nó `no` vem depois de `marco` (ou é ele). */
export function passou(no: string | null, marco: string): boolean {
    // A bancada de dev marca eventos simulados como "c14#<hora>": o marco vale pelo nó de origem.
    const id = no?.split('#')[0] ?? null;
    return id !== null && ORDEM.includes(id) && ORDEM.indexOf(id) >= ORDEM.indexOf(marco);
}
