import { criarCena } from './comum/adaptador';
import Palco from './Palco';

export { Palco };
/** Só a animação de 'ida', no contrato antigo de cenas.ts (CenaProps). */
export const Cena = criarCena(Palco, 'Volta pelas seis épocas até as molduras');
