import { criarCena } from '../final/comum/adaptador';
import type { Palco as TipoPalco } from '../palco';
import Palco from './Palco';

export { Palco };

/** Palco completo da viagem 4 (contrato de ../palco.ts), usado pelo motor de diálogo. */
export const palcoDaViagem4: TipoPalco = Palco;
/** Só a animação de 'ida', no contrato antigo de cenas.ts (CenaProps). */
export const Cena = criarCena(Palco, 'Viagem de 2005 a 2015');
