// Ordem dos nós de docs/dialogos/viagem1.json (gerada a partir do arquivo; atualize se o roteiro mudar).
// O palco usa só para saber se um marco (ex.: 'o PC já ligou') já passou.
export const ORDEM: readonly string[] = [
    's01', 's02', 's03', 'esc1', 's11a', 's11b', 's12', 's13', 's15', 'c01',
    'c02', 'c03', 'c06', 'c08', 'c12', 'c14', 'c15', 'c20', 'c22', 'c23',
    'c27', 'q1', 'q2', 'fim',
];

/** Verdadeiro se o nó `no` vem depois de `marco` (ou é ele). */
export function passou(no: string | null, marco: string): boolean {
    // A bancada de dev marca eventos simulados como "c14#<hora>": o marco vale pelo nó de origem.
    const id = no?.split('#')[0] ?? null;
    return id !== null && ORDEM.includes(id) && ORDEM.indexOf(id) >= ORDEM.indexOf(marco);
}
