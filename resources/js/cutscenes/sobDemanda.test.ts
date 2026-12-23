import { describe, expect, it } from 'vitest';

import { cenas } from './cenas';
import type { CenaDoRoteiro } from './palco';
import { efeitosDoPalco } from './palco';
import { palcoDaPonteAsmSql } from './ponte_asm_sql';
import { palcoDaPonteSqlMd } from './ponte_sql_md';
import { PALCOS_DAS_PONTES, PALCOS_DAS_VIAGENS } from './sobDemanda';

const CENAS: CenaDoRoteiro[] = ['saida', 'ida', 'chegada', 'cartoes'];

/** O lazy() não leva a declaração `cobre`: se ela divergir da do palco real, um efeito some ou sai duas vezes. */
describe('palcos sob demanda', () => {
    it('cada viagem declara a mesma cobertura de efeitos que o palco real, em todas as cenas', () => {
        for (const n of [1, 2, 3, 4, 5] as const) {
            for (const cena of CENAS) expect(efeitosDoPalco(PALCOS_DAS_VIAGENS[n], cena)).toEqual(efeitosDoPalco(cenas[n], cena));
        }
    });

    it('as pontes também', () => {
        for (const cena of CENAS) {
            expect(efeitosDoPalco(PALCOS_DAS_PONTES.ponte_asm_sql, cena)).toEqual(efeitosDoPalco(palcoDaPonteAsmSql, cena));
            expect(efeitosDoPalco(PALCOS_DAS_PONTES.ponte_sql_md, cena)).toEqual(efeitosDoPalco(palcoDaPonteSqlMd, cena));
        }
    });
});
