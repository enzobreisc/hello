import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import AbasDoCelular from './AbasDoCelular';
import type { AbaDoCelular } from './AbasDoCelular';

function Exemplo() {
    const [ativa, setAtiva] = useState<AbaDoCelular>('pedido');
    return <AbasDoCelular ativa={ativa} onEscolher={setAtiva} />;
}

describe('abas do celular (tablist)', () => {
    it('as setas, Home e End trocam de aba e levam o foco junto', () => {
        render(<Exemplo />);
        const aba = (nome: string) => screen.getByRole('tab', { name: nome });
        aba('Pedido').focus();
        fireEvent.keyDown(aba('Pedido'), { key: 'ArrowRight' });
        expect(aba('Código')).toHaveAttribute('aria-selected', 'true');
        expect(aba('Código')).toHaveFocus();
        fireEvent.keyDown(aba('Código'), { key: 'End' });
        expect(aba('Resultado')).toHaveFocus();
        fireEvent.keyDown(aba('Resultado'), { key: 'ArrowRight' });
        expect(aba('Pedido')).toHaveFocus();
        fireEvent.keyDown(aba('Pedido'), { key: 'ArrowLeft' });
        expect(aba('Resultado')).toHaveAttribute('aria-selected', 'true');
        fireEvent.keyDown(aba('Resultado'), { key: 'Home' });
        expect(aba('Pedido')).toHaveFocus();
    });
});
