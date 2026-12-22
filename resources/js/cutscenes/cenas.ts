import type { Palco } from './palco';
import { palcoDaViagem1 } from './viagem1';
import { palcoDaViagem2 } from './viagem2';
import { palcoDaViagem3 } from './viagem3';
import { palcoDaViagem4 } from './viagem4';
import { palcoDaViagem5 } from './viagem5';

/** Viagens existentes: a viagem N leva da fase N para a fase N+1. */
export type NumeroDaViagem = 1 | 2 | 3 | 4 | 5;

/**
 * Palco de cada viagem (contrato em ./palco.ts). Para trocar o palco de uma viagem,
 * troque só a linha correspondente.
 */
export const cenas: Record<NumeroDaViagem, Palco> = {
    1: palcoDaViagem1,
    2: palcoDaViagem2,
    3: palcoDaViagem3,
    4: palcoDaViagem4,
    5: palcoDaViagem5,
};

export function cenaDaViagem(n: number): Palco | undefined {
    return cenas[n as NumeroDaViagem];
}
