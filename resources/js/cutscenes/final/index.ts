import { criarCena } from '../comum/adaptador';
import { COBERTURA_DO_ESTAGIO, comCobertura } from '../palco';
import type { Palco as TipoPalco } from '../palco';
import Palco from './Palco';

export { Palco };

/** Palco completo do final (contrato de ../palco.ts), usado pelo motor de diálogo. */
export const palcoDoFinal: TipoPalco = comCobertura(Palco, COBERTURA_DO_ESTAGIO);
/** Só a animação de 'ida', no contrato antigo de cenas.ts (CenaProps). */
export const Cena = criarCena(Palco, 'Volta pelas seis épocas até as molduras');
