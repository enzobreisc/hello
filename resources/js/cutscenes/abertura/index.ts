/**
 * Registro da abertura (1984 → 1985). O motor de diálogo usa `palcoDaAbertura` com o contrato
 * de `../palco.ts`; `EsperaDoServidor` é a mesma cena de boot, em laço, para quando o servidor acorda.
 */
import { COBERTURA_DO_QUADRO, comCobertura } from '../palco';
import type { Palco } from '../palco';
import PalcoAbertura from './PalcoAbertura';

export const palcoDaAbertura: Palco = comCobertura(PalcoAbertura, COBERTURA_DO_QUADRO);
export { default as EsperaDoServidor } from './EsperaDoServidor';
export { default as EsperaPorDemora } from './EsperaPorDemora';
export { useEsperaDoServidor } from './useEsperaDoServidor';
export { DURACAO_IDA_ABERTURA } from './IdaAbertura';
