import type { Canal } from '../tipos';
import Canal1985 from './Canal1985';

export { default as Notificacao1985 } from './Notificacao1985';
export type { NotificacaoProps } from './Notificacao1985';
export { Canal1985 };

/** O canal de 1985 cumpre o contrato comum dos canais. */
export const canal: Canal = Canal1985;
export default Canal1985;
