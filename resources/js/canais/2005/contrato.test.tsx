import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Notificacao } from './contrato';
import { CONVERSA_SQL1, GUSTAVO } from './fixtures';

describe('aviso de 2005 na página do código', () => {
    it('não fica preso à bandeja: entra no canto da página, sem o bico que aponta o relógio', () => {
        const { container } = render(<Notificacao mensagem={CONVERSA_SQL1[0]} reduzirMovimento={false} onAbrir={() => {}} />);
        const balao = container.querySelector('.c5-balao');
        expect(balao?.parentElement).toHaveClass('c5-aviso-pagina');
    });

    it('a prévia do mensageiro não repete "Fulano diz:"', () => {
        const papo = { ...CONVERSA_SQL1[2], de: GUSTAVO, corpo: 'Gustavo diz:\nvi o e-mail da dona M.' };
        render(<Notificacao mensagem={papo} reduzirMovimento={false} onAbrir={() => {}} />);
        expect(screen.getByRole('status')).toHaveTextContent('vi o e-mail da dona M.');
        expect(screen.getByRole('status')).not.toHaveTextContent('diz:');
    });
});
