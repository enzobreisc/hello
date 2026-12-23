import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { palcoDaAbertura } from './abertura';
import { efeitosDoPalco, EFEITOS_VISUAIS } from './palco';
import type { CenaDoRoteiro, EventoDePalco, Palco } from './palco';
import { palcoDaPonteAsmSql } from './ponte_asm_sql';
import { palcoDaPonteSqlMd } from './ponte_sql_md';
import { palcoDaViagem1 } from './viagem1';
import { palcoDaViagem2 } from './viagem2';
import { palcoDaViagem3 } from './viagem3';
import { palcoDaViagem4 } from './viagem4';
import { palcoDaViagem5 } from './viagem5';
import { palcoDoFinal } from './final';

const PALCOS: Array<[string, Palco, 'quadro' | 'estagio']> = [
    ['abertura', palcoDaAbertura, 'estagio'],
    ['viagem 1', palcoDaViagem1, 'quadro'],
    ['viagem 2', palcoDaViagem2, 'quadro'],
    ['viagem 3', palcoDaViagem3, 'estagio'],
    ['viagem 4', palcoDaViagem4, 'estagio'],
    ['viagem 5', palcoDaViagem5, 'estagio'],
    ['ponte asm → sql', palcoDaPonteAsmSql, 'estagio'],
    ['ponte sql → md', palcoDaPonteSqlMd, 'estagio'],
    ['final', palcoDoFinal, 'estagio'],
];

const INTERJEICAO = '.hp-interjeicao, .pp-interjeicao';

function evento(cena: EventoDePalco['cena']): EventoDePalco {
    return {
        no: 'teste',
        cena,
        falante: 'hello',
        emocao: 'surpreso',
        acao: null,
        efeitos: [
            { tipo: 'interjeicao', valor: '!!' },
            { tipo: 'tremer', valor: 'a tela' },
            { tipo: 'piscar', valor: 'a tela' },
            { tipo: 'zoom', valor: 'na tela' },
        ],
    };
}

const animar = vi.fn();

beforeEach(() => {
    animar.mockClear();
    Element.prototype.animate = animar.mockReturnValue({ cancel() {}, finish() {} }) as unknown as Element['animate'];
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            disconnect() {}
            unobserve() {}
        },
    );
});
afterEach(() => vi.unstubAllGlobals());

describe.each(PALCOS)('palco %s declara o que desenha', (_nome, Palco, kit) => {
    it('declara os quatro efeitos de tela nas cenas de diálogo com quadro', () => {
        for (const cena of ['saida', 'chegada'] as CenaDoRoteiro[]) {
            expect(efeitosDoPalco(Palco, cena)).toEqual(EFEITOS_VISUAIS);
        }
    });

    it.each([false, true])('desenha a interjeição, o tremor e o flash que declarou (movimento reduzido: %s)', (reduzir) => {
        const { container } = render(<Palco cena="chegada" evento={evento('chegada')} reduzirMovimento={reduzir} onIdaFim={() => {}} />);

        expect(container.querySelector(INTERJEICAO)).toHaveTextContent('!!');
        expect(container.querySelector(kit === 'quadro' ? '.hp-quadro' : '.pp-palco')).not.toBeNull();
        // tremor + flash + interjeição: pelo menos três animações do próprio palco
        expect(animar.mock.calls.length).toBeGreaterThanOrEqual(3);
    });
});

describe('cartões "Quem foi"', () => {
    it('palco com fundo calmo sem quadro (abertura, viagens 1 e 2) devolve os efeitos ao motor', () => {
        for (const palco of [palcoDaAbertura, palcoDaViagem1, palcoDaViagem2]) {
            expect(efeitosDoPalco(palco, 'cartoes')).toEqual([]);
        }
    });

    it.each([palcoDaAbertura, palcoDaViagem1, palcoDaViagem2])('o fundo calmo não desenha interjeição, e por isso não declara', (Palco) => {
        const { container } = render(<Palco cena="cartoes" evento={evento('cartoes')} reduzirMovimento={false} onIdaFim={() => {}} />);
        expect(container.querySelector(INTERJEICAO)).toBeNull();
    });
});
