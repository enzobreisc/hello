import type { ComponentType } from 'react';

import type { CenaProps } from './CenaProps';
import CenaPlaceholder from './CenaPlaceholder';
import { Cena as CenaViagem3 } from './viagem3';
import { Cena as CenaViagem4 } from './viagem4';
import { Cena as CenaViagem5 } from './viagem5';

export type { CenaProps } from './CenaProps';

/** Viagens existentes: a viagem N leva da fase N para a fase N+1. */
export type NumeroDaViagem = 1 | 2 | 3 | 4 | 5;

/** Para trocar a cena de uma viagem, troque só a linha correspondente. */
export const cenas: Record<NumeroDaViagem, ComponentType<CenaProps>> = {
    1: CenaPlaceholder,
    2: CenaPlaceholder,
    3: CenaViagem3,
    4: CenaViagem4,
    5: CenaViagem5,
};

export function cenaDaViagem(n: number): ComponentType<CenaProps> | undefined {
    return cenas[n as NumeroDaViagem];
}
