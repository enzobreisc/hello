import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import DivisoriaDoConsole, { ALTURA_MINIMA_DO_CONSOLE, lerAlturaGuardada } from './DivisoriaDoConsole';

function montar() {
    // O jsdom não mede nada: a janela tem 800 px e o console 250.
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(800);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        return (this.classList.contains('casca-console') ? { height: 250, bottom: 900 } : { height: 0, bottom: 900 }) as DOMRect;
    });
    const centro = createRef<HTMLDivElement>();
    const onAltura = vi.fn();
    render(
        <div ref={centro}>
            <section className="casca-console" />
            <DivisoriaDoConsole centro={centro} onAltura={onAltura} />
        </div>,
    );
    return { onAltura, separador: screen.getByRole('separator', { name: 'Altura do console' }) };
}

beforeEach(() => window.localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('divisória do console', () => {
    it('é um separador que pega foco e mostra os limites', () => {
        const { separador } = montar();
        expect(separador).toHaveAttribute('tabindex', '0');
        expect(separador).toHaveAttribute('aria-orientation', 'horizontal');
        expect(separador).toHaveAttribute('aria-valuemin', String(ALTURA_MINIMA_DO_CONSOLE));
        expect(separador).toHaveAttribute('aria-valuemax', '600');
    });

    it('as setas crescem e encolhem o console, e o valor fica guardado', () => {
        const { separador, onAltura } = montar();
        fireEvent.keyDown(separador, { key: 'ArrowUp' });
        expect(onAltura).toHaveBeenLastCalledWith(274);
        expect(lerAlturaGuardada()).toBe(274);
        fireEvent.keyDown(separador, { key: 'ArrowDown' });
        expect(onAltura).toHaveBeenLastCalledWith(226);
    });

    it('Home e End vão até os limites, e nunca passam deles', () => {
        const { separador, onAltura } = montar();
        fireEvent.keyDown(separador, { key: 'End' });
        expect(onAltura).toHaveBeenLastCalledWith(ALTURA_MINIMA_DO_CONSOLE);
        fireEvent.keyDown(separador, { key: 'Home' });
        expect(onAltura).toHaveBeenLastCalledWith(600);
    });

    it('arrastar com o ponteiro mede a partir do fundo do contêiner; duplo clique volta ao tamanho de sempre', () => {
        const { separador, onAltura } = montar();
        fireEvent.pointerDown(separador, { pointerId: 1 });
        fireEvent.pointerMove(separador, { clientY: 600 });
        expect(onAltura).toHaveBeenLastCalledWith(300);
        fireEvent.pointerUp(separador, { pointerId: 1 });
        fireEvent.pointerMove(separador, { clientY: 100 });
        expect(onAltura).toHaveBeenLastCalledWith(300);
        fireEvent.doubleClick(separador);
        expect(onAltura).toHaveBeenLastCalledWith(null);
        expect(lerAlturaGuardada()).toBeNull();
    });
});
