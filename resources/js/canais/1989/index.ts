import type { Canal } from '../tipos';
import Canal1989 from './Canal1989';

export { default as Notificacao1989 } from './Notificacao1989';
export type { NotificacaoProps } from './Notificacao1989';
export { Canal1989 };

/** O canal de 1989 cumpre o contrato comum dos canais. */
export const canal: Canal = Canal1989;
export default Canal1989;
