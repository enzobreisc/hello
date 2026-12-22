import type { ComponentType } from 'react';

import type { CenaProps } from './CenaProps';
import CenaPlaceholder from './CenaPlaceholder';
import { cenaDaViagem1 } from './viagem1';
import { cenaDaViagem2 } from './viagem2';

export type { CenaProps } from './CenaProps';

/** Viagens existentes: a viagem N leva da fase N para a fase N+1. */
export type NumeroDaViagem = 1 | 2 | 3 | 4 | 5;

/** Para trocar a cena de uma viagem, troque só a linha correspondente. */
export const cenas: Record<NumeroDaViagem, ComponentType<CenaProps>> = {
    1: cenaDaViagem1,
    2: cenaDaViagem2,
    3: CenaPlaceholder,
    4: CenaPlaceholder,
    5: CenaPlaceholder,
};

export function cenaDaViagem(n: number): ComponentType<CenaProps> | undefined {
    return cenas[n as NumeroDaViagem];
}
