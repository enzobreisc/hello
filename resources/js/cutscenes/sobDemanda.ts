import { lazy } from 'react';
import type { ComponentType } from 'react';

import type { NumeroDaViagem } from './cenas';
import { COBERTURA_DO_ESTAGIO, COBERTURA_DO_QUADRO, comCobertura } from './palco';
import type { CoberturaDoPalco, Palco, PalcoProps } from './palco';

/**
 * Os palcos da página de viagem, cada um num pacote próprio: só desce o da viagem aberta. O `lazy()` não carrega a
 * declaração `cobre` do palco real, então ela é repetida aqui (o teste confere que bate com a do módulo).
 */
function sobDemanda(carregar: () => Promise<ComponentType<PalcoProps>>, cobre: CoberturaDoPalco): Palco {
    return comCobertura(lazy(() => carregar().then((p) => ({ default: p }))), cobre);
}

export const PALCOS_DAS_VIAGENS: Record<NumeroDaViagem, Palco> = {
    1: sobDemanda(() => import('./viagem1').then((m) => m.palcoDaViagem1), COBERTURA_DO_QUADRO),
    2: sobDemanda(() => import('./viagem2').then((m) => m.palcoDaViagem2), COBERTURA_DO_QUADRO),
    3: sobDemanda(() => import('./viagem3').then((m) => m.palcoDaViagem3), COBERTURA_DO_ESTAGIO),
    4: sobDemanda(() => import('./viagem4').then((m) => m.palcoDaViagem4), COBERTURA_DO_ESTAGIO),
    5: sobDemanda(() => import('./viagem5').then((m) => m.palcoDaViagem5), COBERTURA_DO_ESTAGIO),
};

/** Palcos das pontes da versão 1, pelo id do roteiro. */
export const PALCOS_DAS_PONTES: Record<string, Palco> = {
    ponte_asm_sql: sobDemanda(() => import('./ponte_asm_sql').then((m) => m.palcoDaPonteAsmSql), COBERTURA_DO_ESTAGIO),
    ponte_sql_md: sobDemanda(() => import('./ponte_sql_md').then((m) => m.palcoDaPonteSqlMd), COBERTURA_DO_ESTAGIO),
};

export function palcoDaViagemSobDemanda(n: number): Palco | undefined {
    return PALCOS_DAS_VIAGENS[n as NumeroDaViagem];
}
