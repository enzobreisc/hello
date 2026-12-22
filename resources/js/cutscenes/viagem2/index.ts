import type { Palco } from '../palco';
import { comoCena } from '../abertura/comum/comoCena';
import PalcoViagem2 from './PalcoViagem2';

/** Palco completo da viagem 2 (contrato de ../palco.ts), usado pelo motor de diálogo. */
export const palcoDaViagem2: Palco = PalcoViagem2;

/** Versão para cenas.ts (contrato CenaProps): só a animação de ida, que chama onFim no fim ou ao pular. */
export const cenaDaViagem2 = comoCena(PalcoViagem2, 'viagem2');
