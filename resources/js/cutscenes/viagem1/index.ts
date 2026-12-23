import { COBERTURA_DO_ESTAGIO, comCobertura } from '../palco';
import type { Palco } from '../palco';
import { comoCena } from '../comum/comoCena';
import PalcoViagem1 from './PalcoViagem1';

/** Palco completo da viagem 1 (contrato de ../palco.ts), usado pelo motor de diálogo. */
export const palcoDaViagem1: Palco = comCobertura(PalcoViagem1, COBERTURA_DO_ESTAGIO);

/** Versão para cenas.ts (contrato CenaProps): só a animação de ida, que chama onFim no fim ou ao pular. */
export const cenaDaViagem1 = comoCena(PalcoViagem1, 'viagem1');
