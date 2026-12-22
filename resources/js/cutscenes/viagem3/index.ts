import { criarCena } from '../comum/adaptador';
import { COBERTURA_DO_ESTAGIO, comCobertura } from '../palco';
import type { Palco as TipoPalco } from '../palco';
import Palco from './Palco';

export { Palco };

/** Palco completo da viagem 3 (contrato de ../palco.ts), usado pelo motor de diálogo. */
export const palcoDaViagem3: TipoPalco = comCobertura(Palco, COBERTURA_DO_ESTAGIO);
/** Só a animação de 'ida', no contrato antigo de cenas.ts (CenaProps). */
export const Cena = criarCena(Palco, 'Viagem de 2000 a 2005');
