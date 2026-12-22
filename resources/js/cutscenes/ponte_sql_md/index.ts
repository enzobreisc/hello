import { COBERTURA_DO_ESTAGIO, comCobertura } from '../palco';
import type { Palco as TipoPalco } from '../palco';
import Palco from './Palco';

export { Palco };

/** Palco da ponte 2 da versão 1 (2005 -> 2026), contrato de ../palco.ts. */
export const palcoDaPonteSqlMd: TipoPalco = comCobertura(Palco, COBERTURA_DO_ESTAGIO);
