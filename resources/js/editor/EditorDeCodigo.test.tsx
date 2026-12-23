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
