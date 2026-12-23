import { render, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import Estagio from '../Estagio';
import { luzDaHora } from './luzDaHora';

describe('luz pela hora do dia', () => {
    it('meio-dia é neutro; noite e fim de tarde tingem o cenário', () => {
        expect(luzDaHora(13).forca).toBe(0);
        expect(luzDaHora(2).forca).toBeGreaterThan(0.4);
        expect(luzDaHora(18).tinta).toBe('rgb(255, 140, 70)');
        expect(luzDaHora(18.5).forca).toBeGreaterThan(luzDaHora(16).forca);
    });

    it('aceita hora fora de 0–24 e anda sem saltos', () => {
        expect(luzDaHora(25)).toEqual(luzDaHora(1));
        expect(luzDaHora(-1)).toEqual(luzDaHora(23));
        for (let h = 0; h < 24; h += 0.25) {
            expect(Math.abs(luzDaHora(h + 0.25).forca - luzDaHora(h).forca)).toBeLessThan(0.1);
        }
    });
});

function palco(reduzir: boolean) {
    return render(
        <Estagio rotulo="cena de teste" reacoes={null} reduzir={reduzir} hora={18.5}>
            <rect width={10} height={10} />
        </Estagio>,
    );
}

describe('efeitos no Estagio', () => {
    beforeAll(() => {
        // jsdom não tem ResizeObserver (o Estagio mede o palco com ele).
        vi.stubGlobal(
            'ResizeObserver',
            class {
                observe() {}
                disconnect() {}
            },
        );
    });

    it('sem movimento reduzido, a luz da hora entra (pacote sob demanda) e a paralaxe liga', async () => {
        const { container } = palco(false);
        await waitFor(() => expect(container.querySelector('.pp-luz-hora')).not.toBeNull());
        expect(container.querySelector('.pp-luz-hora')?.getAttribute('data-hora')).toBe('18.5');
        expect(container.querySelector('.pp-palco')?.hasAttribute('data-paralaxe')).toBe(true);
    });

    it('com movimento reduzido, nem luz nem paralaxe', async () => {
        const { container } = palco(true);
        await new Promise((r) => setTimeout(r, 50));
        expect(container.querySelector('.pp-luz-hora')).toBeNull();
        expect(container.querySelector('.pp-palco')?.hasAttribute('data-paralaxe')).toBe(false);
    });
});
