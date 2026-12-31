import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import AvisoDeAjuda from './AvisoDeAjuda';

describe('AvisoDeAjuda', () => {
    it('avisa na tela de fase que a tarefa vale 0 ponto e que dá para resolver mesmo assim', () => {
        render(<AvisoDeAjuda comAjuda concluida={false} />);
        const aviso = screen.getByRole('note');
        expect(aviso).toHaveTextContent('0 ponto');
        expect(aviso).toHaveTextContent(/fora do ranking/);
        expect(aviso).toHaveTextContent(/Passeio ou a solução comentada/);
        expect(aviso).toHaveTextContent(/resolver mesmo assim/);
        expect(aviso).not.toHaveTextContent(/à vista/);
    });

    it('não aparece sem ajuda nem depois de concluída (o resumo assume)', () => {
        const { container, rerender } = render(<AvisoDeAjuda comAjuda={false} concluida={false} />);
        expect(container).toBeEmptyDOMElement();
        rerender(<AvisoDeAjuda comAjuda concluida />);
        expect(container).toBeEmptyDOMElement();
    });
});
