import { EditorView } from '@codemirror/view';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import EditorDeCodigo from './EditorDeCodigo';
import type { LinguagemDoEditor } from './EditorDeCodigo';

async function montar(linguagem: LinguagemDoEditor, valor: string, hl = -1) {
    const { container } = render(<EditorDeCodigo valor={valor} onChange={() => {}} hl={hl} linguagem={linguagem} rotulo="Código" />);
    const raiz = container.querySelector('.cm-editor') as HTMLElement;
    const view = EditorView.findFromDOM(raiz) as EditorView;
    return { container, view, conteudo: container.querySelector('.cm-content') as HTMLElement };
}

/** Digita um caractere pelo mesmo caminho do teclado: os tratadores de entrada do editor. */
function digitar(view: EditorView, texto: string) {
    const { from, to } = view.state.selection.main;
    const tratado = view.state.facet(EditorView.inputHandler).some((h) => h(view, from, to, texto, () => view.state.update({ changes: { from, to, insert: texto } })));
    if (!tratado) view.dispatch({ changes: { from, to, insert: texto }, selection: { anchor: from + texto.length } });
}

describe('realce de C e PHP carregado sob demanda', () => {
    it('o texto aparece de imediato e as cores chegam quando o módulo carrega', async () => {
        const { container } = await montar('c', 'int main() { return 0; } /* fim */');
        expect(container.querySelector('.cm-line')?.textContent).toContain('int main');
        await waitFor(() => expect(container.querySelector('.tok-tipo')?.textContent).toBe('int'));
        expect(Array.from(container.querySelectorAll('.tok-palavra')).map((e) => e.textContent)).toEqual(['return']);
        expect(container.querySelector('.tok-comentario')?.textContent).toBe('/* fim */');
        expect(container.querySelector('.tok-funcao')?.textContent).toBe('main');
    });

    it('PHP colore variável e a linha destacada continua marcada', async () => {
        const { container } = await montar('php', '<?php\n$nome = "oi";\n?>', 1);
        await waitFor(() => expect(container.querySelector('.tok-variavel')?.textContent).toBe('$nome'));
        const linhas = container.querySelectorAll('.cm-line');
        expect(linhas[1].classList.contains('cm-linha-destacada')).toBe(true);
        expect(linhas[1].querySelector('.tok-texto')?.textContent).toBe('"oi"');
    });

    it('Assembly e SQL não baixam nada e seguem como antes', async () => {
        const { container } = await montar('sql', 'SELECT 1');
        expect(container.querySelector('.tok-palavra')?.textContent).toBe('SELECT');
        const asm = await montar('asm', 'MOV AX, 1');
        // O Assembly tem o realce próprio e síncrono: nada para baixar.
        expect(asm.container.querySelector('.tok-palavra')?.textContent).toBe('MOV');
    });
});

describe('recuo e pares no editor de C', () => {
    it('Enter depois de { recua um nível e mantém a margem das linhas seguintes', async () => {
        const { view, conteudo } = await montar('c', 'if (x) {');
        await waitFor(() => expect(view.state.facet(EditorView.inputHandler).length).toBeGreaterThan(0));
        view.dispatch({ selection: { anchor: view.state.doc.length } });
        fireEvent.keyDown(conteudo, { key: 'Enter', code: 'Enter', keyCode: 13 });
        expect(view.state.doc.toString()).toBe('if (x) {\n    ');
        fireEvent.keyDown(conteudo, { key: 'Enter', code: 'Enter', keyCode: 13 });
        expect(view.state.doc.toString()).toBe('if (x) {\n    \n    ');
    });

    it('Enter entre { e } abre três linhas', async () => {
        const { view, conteudo } = await montar('c', 'void f() {}');
        await waitFor(() => expect(view.state.facet(EditorView.inputHandler).length).toBeGreaterThan(0));
        view.dispatch({ selection: { anchor: 10 } });
        fireEvent.keyDown(conteudo, { key: 'Enter', code: 'Enter', keyCode: 13 });
        expect(view.state.doc.toString()).toBe('void f() {\n    \n}');
        expect(view.state.selection.main.head).toBe(15);
    });

    it('} sozinho na linha volta para a margem do { que ele fecha', async () => {
        const { view } = await montar('c', 'if (x) {\n    a();\n    ');
        await waitFor(() => expect(view.state.facet(EditorView.inputHandler).length).toBeGreaterThan(0));
        view.dispatch({ selection: { anchor: view.state.doc.length } });
        digitar(view, '}');
        expect(view.state.doc.toString()).toBe('if (x) {\n    a();\n}');
    });

    it('abre parêntese e aspas com par, passa por cima do fechador e apaga o par com Backspace', async () => {
        const { view, conteudo } = await montar('c', '');
        await waitFor(() => expect(view.state.facet(EditorView.inputHandler).length).toBeGreaterThan(0));
        digitar(view, '(');
        expect(view.state.doc.toString()).toBe('()');
        digitar(view, '"');
        expect(view.state.doc.toString()).toBe('("")');
        digitar(view, 'a');
        digitar(view, '"');
        digitar(view, ')');
        expect(view.state.doc.toString()).toBe('("a")');
        expect(view.state.selection.main.head).toBe(5);
        view.dispatch({ changes: { from: 0, to: 5, insert: '()' }, selection: { anchor: 1 } });
        fireEvent.keyDown(conteudo, { key: 'Backspace', code: 'Backspace', keyCode: 8 });
        expect(view.state.doc.toString()).toBe('');
    });

    it('apóstrofo no meio de palavra não ganha par', async () => {
        const { view } = await montar('php', '<?php // não');
        await waitFor(() => expect(view.state.facet(EditorView.inputHandler).length).toBeGreaterThan(0));
        view.dispatch({ selection: { anchor: view.state.doc.length } });
        digitar(view, "'");
        expect(view.state.doc.toString()).toBe("<?php // não'");
    });

    it('marca os dois parênteses do par, e ignora o que está dentro de texto e comentário', async () => {
        const { container, view } = await montar('c', 'f(a, ")", b);');
        await waitFor(() => expect(container.querySelector('.tok-texto')).not.toBeNull());
        view.dispatch({ selection: { anchor: 1 } });
        await waitFor(() => expect(container.querySelectorAll('.cm-par-par').length).toBe(2));
        expect(view.state.doc.sliceString(1, 2)).toBe('(');
        expect(Array.from(container.querySelectorAll('.cm-par-par')).map((e) => e.textContent)).toEqual(['(', ')']);
        expect(container.querySelector('.cm-par-par:last-of-type')).not.toBeNull();
    });

    it('parêntese sem par recebe a marca de erro', async () => {
        const { container, view } = await montar('c', 'f(a, b;');
        await waitFor(() => expect(container.querySelector('.tok-funcao')).not.toBeNull());
        view.dispatch({ selection: { anchor: 1 } });
        await waitFor(() => expect(container.querySelector('.cm-par-sem')?.textContent).toBe('('));
    });
});

describe('Tab e Shift-Tab em C', () => {
    it('Tab com várias linhas recua todas; Shift-Tab desfaz', async () => {
        const { view, conteudo } = await montar('c', 'a;\nb;\nc;');
        view.dispatch({ selection: { anchor: 0, head: 5 } });
        fireEvent.keyDown(conteudo, { key: 'Tab', code: 'Tab', keyCode: 9 });
        expect(view.state.doc.toString()).toBe('    a;\n    b;\nc;');
        fireEvent.keyDown(conteudo, { key: 'Tab', code: 'Tab', keyCode: 9, shiftKey: true });
        expect(view.state.doc.toString()).toBe('a;\nb;\nc;');
    });
});
