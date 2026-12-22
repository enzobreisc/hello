import { criarCena } from '../final/comum/adaptador';
import Palco from './Palco';

export { Palco };
/** Só a animação de 'ida', no contrato antigo de cenas.ts (CenaProps). */
export const Cena = criarCena(Palco, 'Viagem de 2015 a 2026');
