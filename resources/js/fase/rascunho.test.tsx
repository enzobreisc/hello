import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { FaseDoJogo, TarefaDoJogo } from '../tipos';
import FaixaDoRascunho from './casca/FaixaDoRascunho';
import { LIMITE_DO_RASCUNHO, chaveDoRascunho, useJogo } from './useJogo';

const antes = vi.fn();
let aoNavegar: ((e: unknown) => boolean | void) | null = null;

vi.mock('@inertiajs/react', () => ({
    router: {
        reload: vi.fn(),
        on: (_nome: string, f: (e: unknown) => boolean | void) => {
            aoNavegar = f;
            return antes;
        },
    },
}));

const tarefa: TarefaDoJogo = {
    id: 'asm-1',
    fase: 1,
    versao: 1,
    nome: 'Tarefa',
    desc: '',
    historia: '',
    enunciado: '',
    code: 'MOV AX, 1\nEND',
    hl: 0,
    dt: '',
    db: '',
    de: '',
    chefe: false,
    tela: null,
    etapas: [],
};
const fase: FaseDoJogo = { numero: 1, ano: 1985, linguagem: 'Assembly', arquivo: 'hello.asm', versao: 1, tarefas: [tarefa] };
const chave = chaveDoRascunho(tarefa, 'normal');

beforeEach(() => {
    window.localStorage.clear();
    aoNavegar = null;
    antes.mockClear();
});

describe('rascunho do código', () => {
    it('um rascunho guardado volta com a hora e pode ser descartado', () => {
        window.localStorage.setItem(chave, 'MOV AX, 99');
        window.localStorage.setItem(`${chave}:em`, String(new Date(2026, 0, 5, 14, 32).getTime()));
        const { result } = renderHook(() => useJogo(fase, null));
        expect(result.current.codigo).toBe('MOV AX, 99');
        expect(result.current.rascunhoRetomado).not.toBeNull();

        const { rerender } = render(<FaixaDoRascunho rascunho={result.current.rascunhoRetomado} onDescartar={result.current.descartarRascunho} />);
        expect(screen.getByRole('status')).toHaveTextContent('Retomei seu rascunho de 14:32.');
        fireEvent.click(screen.getByRole('button', { name: 'Descartar' }));
        rerender(<FaixaDoRascunho rascunho={result.current.rascunhoRetomado} onDescartar={result.current.descartarRascunho} />);
        expect(result.current.codigo).toBe(tarefa.code);
        expect(result.current.rascunhoRetomado).toBeNull();
        expect(window.localStorage.getItem(chave)).toBeNull();
        expect(window.localStorage.getItem(`${chave}:em`)).toBeNull();
    });

    it('sem rascunho (ou igual ao código inicial) não há faixa', () => {
        const { result } = renderHook(() => useJogo(fase, null));
        expect(result.current.rascunhoRetomado).toBeNull();
        expect(render(<FaixaDoRascunho rascunho={null} onDescartar={() => {}} />).container).toBeEmptyDOMElement();
    });

    it('o que o jogador digita é guardado com a hora, e um texto enorme não vai para o navegador', () => {
        const { result } = renderHook(() => useJogo(fase, null));
        act(() => result.current.setCodigo('MOV AX, 7'));
        expect(window.localStorage.getItem(chave)).toBe('MOV AX, 7');
        expect(Number(window.localStorage.getItem(`${chave}:em`))).toBeGreaterThan(0);
        act(() => result.current.setCodigo('X'.repeat(LIMITE_DO_RASCUNHO + 1)));
        expect(window.localStorage.getItem(chave)).toBeNull();
        expect(result.current.codigo).toHaveLength(LIMITE_DO_RASCUNHO + 1);
    });

    it('fechar a aba com código que ninguém executou pede confirmação; sem alteração, não', () => {
        const { result } = renderHook(() => useJogo(fase, null));
        const limpo = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(limpo);
        expect(limpo.defaultPrevented).toBe(false);

        act(() => result.current.setCodigo('MOV AX, 7'));
        const sujo = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(sujo);
        expect(sujo.defaultPrevented).toBe(true);
    });

    it('sair para outra página pergunta; recarregar a mesma página não', () => {
        const { result } = renderHook(() => useJogo(fase, null));
        const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false);
        act(() => result.current.setCodigo('MOV AX, 7'));
        expect(aoNavegar?.({ detail: { visit: { url: new URL('/perfil', window.location.href) } } })).toBe(false);
        expect(confirmar).toHaveBeenCalledOnce();
        expect(aoNavegar?.({ detail: { visit: { url: new URL(window.location.href) } } })).toBeUndefined();
        expect(confirmar).toHaveBeenCalledOnce();
    });
});
