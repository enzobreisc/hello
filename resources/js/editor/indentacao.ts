import type { EditorView } from '@codemirror/view';

/** Um nível de recuo: o mesmo que a tecla Tab insere. */
export const RECUO = '    ';

/** Linhas tocadas pela seleção principal (a última linha não conta se a seleção termina no começo dela). */
function linhasDaSelecao(view: EditorView): { de: number; ate: number } {
    const { from, to } = view.state.selection.main;
    const doc = view.state.doc;
    const de = doc.lineAt(from).number;
    let ate = doc.lineAt(to).number;
    if (to > from && doc.line(ate).from === to) ate--;
    return { de, ate: Math.max(de, ate) };
}

export function selecaoEmVariasLinhas(view: EditorView): boolean {
    const { de, ate } = linhasDaSelecao(view);
    return ate > de;
}

/** A linha do cursor começa com espaço ou tab (o Shift-Tab só age se houver o que tirar). */
export function linhaTemRecuo(view: EditorView): boolean {
    return /^[ \t]/.test(view.state.doc.lineAt(view.state.selection.main.head).text);
}

/** Tab/Shift-Tab sobre linhas: põe ou tira um nível de recuo de cada linha tocada. */
export function recuarLinhas(view: EditorView, sentido: 1 | -1): boolean {
    const { de, ate } = linhasDaSelecao(view);
    const mudancas: { from: number; to?: number; insert?: string }[] = [];
    for (let n = de; n <= ate; n++) {
        const linha = view.state.doc.line(n);
        if (sentido === 1) {
            if (linha.length > 0) mudancas.push({ from: linha.from, insert: RECUO });
        } else {
            const m = /^(?: {1,4}|\t)/.exec(linha.text);
            if (m) mudancas.push({ from: linha.from, to: linha.from + m[0].length });
        }
    }
    if (mudancas.length === 0) return false;
    view.dispatch({ changes: mudancas, userEvent: sentido === 1 ? 'input.indent' : 'delete.dedent' });
    return true;
}
