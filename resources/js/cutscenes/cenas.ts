import PalcoPadrao from '../dialogos/PalcoPadrao';
import type { Palco } from './palco';

export type { CenaProps } from './CenaProps';

/** Viagens existentes: a viagem N leva da fase N para a fase N+1. */
export type NumeroDaViagem = 1 | 2 | 3 | 4 | 5;

/**
 * Palco de cada viagem (contrato em ./palco.ts). Para trocar o palco de uma viagem,
 * troque só a linha correspondente; PalcoPadrao é o provisório.
 */
export const cenas: Record<NumeroDaViagem, Palco> = {
    1: PalcoPadrao,
    2: PalcoPadrao,
    3: PalcoPadrao,
    4: PalcoPadrao,
    5: PalcoPadrao,
};

export function cenaDaViagem(n: number): Palco | undefined {
    return cenas[n as NumeroDaViagem];
}
