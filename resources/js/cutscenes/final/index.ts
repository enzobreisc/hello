import { criarCena } from '../comum/adaptador';
import type { Palco as TipoPalco } from '../palco';
import Palco from './Palco';

export { Palco };

/** Palco completo do final (contrato de ../palco.ts), usado pelo motor de diálogo. */
export const palcoDoFinal: TipoPalco = Palco;
/** Só a animação de 'ida', no contrato antigo de cenas.ts (CenaProps). */
export const Cena = criarCena(Palco, 'Volta pelas seis épocas até as molduras');
