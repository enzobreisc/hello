import { EditorView } from '@codemirror/view';
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// O CodeMirror decide se é Mac quando o módulo carrega: o navegador falso precisa ser um Mac antes do import.
vi.hoisted(() => {
    Object.defineProperty(window.navigator, 'platform', { value: 'MacIntel', configurable: true });
});

import EditorDeCodigo from './EditorDeCodigo';

function montar() {
    const aoExecutar = vi.fn();
    const { container } = render(<EditorDeCodigo valor="NOP" onChange={() => {}} hl={-1} linguagem="asm" rotulo="Código" aoExecutar={aoExecutar} />);
    const conteudo = container.querySelector('.cm-content') as HTMLElement;
    return { aoExecutar, conteudo };
}

describe('EditorDeCodigo no Mac', () => {
    it('Ctrl+Enter executa, como a tela ensina', () => {
        const { aoExecutar, conteudo } = montar();
        fireEvent.keyDown(conteudo, { key: 'Enter', code: 'Enter', keyCode: 13, ctrlKey: true });
        expect(aoExecutar).toHaveBeenCalledTimes(1);
    });

    it('Cmd+Enter também executa', () => {
        const { aoExecutar, conteudo } = montar();
        fireEvent.keyDown(conteudo, { key: 'Enter', code: 'Enter', keyCode: 13, metaKey: true });
        expect(aoExecutar).toHaveBeenCalledTimes(1);
    });
});

const MOLDURA = ['A>EDLIN HELLO.ASM', '*L', '       1:*DADOS   SEGMENT', '       2: SOMA:   ADD  AX, 1 ; soma', '*E', 'A>_'].join('\n');

describe('EditorDeCodigo em Assembly', () => {
    function montarAsm(extra: Partial<Parameters<typeof EditorDeCodigo>[0]> = {}) {
        const onChange = vi.fn();
        const r = render(<EditorDeCodigo valor={MOLDURA} onChange={onChange} hl={3} linguagem="asm" rotulo="Código" {...extra} />);
        return { onChange, ...r, conteudo: r.container.querySelector('.cm-content') as HTMLElement };
    }

    it('mostra só o código: a moldura e o prefixo numérico ficam fora do texto', () => {
        const { conteudo } = montarAsm();
        expect(conteudo.textContent).toBe('DADOS   SEGMENTSOMA:   ADD  AX, 1 ; soma');
    });

    it('os números de linha vão para o gutter', () => {
        const { container } = montarAsm();
        expect(Array.from(container.querySelectorAll('.cm-lineNumbers .cm-gutterElement')).map((e) => e.textContent)).toContain('2');
    });

    it('o destaque cai na linha certa, mesmo sem o cabeçalho (hl conta a moldura)', () => {
        const { container } = montarAsm();
        expect(container.querySelector('.cm-linha-destacada')?.textContent).toContain('SOMA:');
    });

    it('colore mnemônico, registrador, número e comentário', () => {
        const { container } = montarAsm();
        const por = (c: string) => Array.from(container.querySelectorAll(`.tok-${c}`)).map((e) => e.textContent);
        expect(por('palavra')).toEqual(['ADD']);
        expect(por('tipo')).toEqual(['AX']);
        expect(por('comentario')).toEqual(['; soma']);
    });

    it('marca a linha em que o montador parou', () => {
        const { container } = montarAsm({ linhaComErro: 2 });
        expect(container.querySelector('.cm-linha-com-erro')?.textContent).toContain('SOMA:');
        expect(container.querySelector('.cm-marca-de-erro')).not.toBeNull();
    });

    it('texto que vem de fora (voltar ao código inicial) entra no editor sem voltar pelo onChange', () => {
        const { onChange, rerender, container } = montarAsm();
        const outro = ['A>EDLIN HELLO.ASM', '*L', '       1:*NOP', '*E', 'A>_'].join('\n');
        rerender(<EditorDeCodigo valor={outro} onChange={onChange} hl={-1} linguagem="asm" rotulo="Código" />);
        expect(container.querySelector('.cm-content')?.textContent).toBe('NOP');
        expect(onChange).not.toHaveBeenCalled();
    });

    it('devolve o foco ao editor quando o resultado chega', () => {
        const { container, rerender } = montarAsm({ devolverFocoQuando: null });
        expect(document.activeElement).not.toBe(container.querySelector('.cm-content'));
        rerender(<EditorDeCodigo valor={MOLDURA} onChange={() => {}} hl={3} linguagem="asm" rotulo="Código" devolverFocoQuando={{ ok: true }} />);
        expect(document.activeElement).toBe(container.querySelector('.cm-content'));
    });
});

describe('EditorDeCodigo: teclado, realce e acessibilidade', () => {
    const recuada = ['A>EDLIN HELLO.ASM', '*L', '       1:*DADOS   SEGMENT', `       2:                 ADD  AX, 1`, '*E', 'A>_'].join('\n');

    it('Shift+Tab tira um nível de recuo em Assembly, em vez de levar o foco embora', () => {
        const { container } = render(<EditorDeCodigo valor={recuada} onChange={() => {}} hl={-1} linguagem="asm" rotulo="Código" />);
        const view = EditorView.findFromDOM(container.querySelector('.cm-editor') as HTMLElement) as EditorView;
        view.dispatch({ selection: { anchor: view.state.doc.line(2).to } });
        const conteudo = container.querySelector('.cm-content') as HTMLElement;
        const antes = view.state.doc.line(2).text.length;
        fireEvent.keyDown(conteudo, { key: 'Tab', code: 'Tab', keyCode: 9, shiftKey: true });
        expect(view.state.doc.line(2).text.length).toBe(antes - 4);
    });

    it('sem recuo o Shift+Tab não faz nada e deixa o foco sair', () => {
        const { container } = render(<EditorDeCodigo valor={recuada} onChange={() => {}} hl={-1} linguagem="asm" rotulo="Código" />);
        const view = EditorView.findFromDOM(container.querySelector('.cm-editor') as HTMLElement) as EditorView;
        view.dispatch({ selection: { anchor: 0 } });
        const antes = view.state.doc.toString();
        fireEvent.keyDown(container.querySelector('.cm-content') as HTMLElement, { key: 'Tab', code: 'Tab', keyCode: 9, shiftKey: true });
        expect(view.state.doc.toString()).toBe(antes);
    });

    it('a linha com recuo grande continua colorida', () => {
        const { container } = render(<EditorDeCodigo valor={recuada} onChange={() => {}} hl={-1} linguagem="asm" rotulo="Código" />);
        expect(Array.from(container.querySelectorAll('.tok-palavra')).map((e) => e.textContent)).toEqual(['ADD']);
    });

    it('a dica de Esc e Tab está ligada ao editor por aria-describedby', () => {
        const { container } = render(<EditorDeCodigo valor="NOP" onChange={() => {}} hl={-1} linguagem="asm" rotulo="Código" />);
        const id = container.querySelector('.cm-content')?.getAttribute('aria-describedby') ?? '';
        expect(id).not.toBe('');
        expect(container.ownerDocument.getElementById(id)?.textContent).toMatch(/Esc e depois Tab saem do editor/);
    });
});
