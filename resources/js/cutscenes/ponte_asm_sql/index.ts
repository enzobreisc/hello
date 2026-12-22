import { COBERTURA_DO_ESTAGIO, comCobertura } from '../palco';
import type { Palco as TipoPalco } from '../palco';
import Palco from './Palco';

export { Palco };

/** Palco da ponte 1 da versão 1 (1985 -> 2005), contrato de ../palco.ts. */
export const palcoDaPonteAsmSql: TipoPalco = comCobertura(Palco, COBERTURA_DO_ESTAGIO);
