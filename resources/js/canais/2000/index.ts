import type { Canal } from '../tipos';
import Canal2000 from './Canal2000';

export { default as Notificacao2000 } from './Notificacao2000';
export type { NotificacaoProps } from './Notificacao2000';
export { Canal2000 };

/** O canal de 2000 cumpre o contrato comum dos canais. */
export const canal: Canal = Canal2000;
export default Canal2000;
