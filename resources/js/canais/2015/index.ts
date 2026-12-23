import type { Canal } from '../tipos';
import Canal2015 from './Canal2015';

export { default as Notificacao2015 } from './Notificacao2015';
export { Canal2015 };

/** O canal de 2015 cumpre o contrato comum dos canais. */
export const canal: Canal = Canal2015;
export default Canal2015;
