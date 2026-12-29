import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import ResumoDaTarefa from './ResumoDaTarefa';

describe('ResumoDaTarefa com ajuda', () => {
    it('explica que a ajuda pode ter sido a solução comentada ou o Passeio, sem afirmar que o jogador viu a solução', () => {
        render(<ResumoDaTarefa resumo={{ modo: 'normal', pontos: 0, com_ajuda: true }} />);

        const aviso = screen.getByRole('status');
        expect(aviso).toHaveTextContent('0 pontos.');
        expect(aviso).toHaveTextContent(/solução comentada ou o Passeio/);
        expect(aviso).not.toHaveTextContent(/Você viu a solução/);
        expect(aviso).toHaveTextContent(/fora do ranking/);
    });
});
