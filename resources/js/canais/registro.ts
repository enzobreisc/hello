import type { ComponentType } from 'react';

import { Canal1985, Notificacao1985 } from './1985';
import CanalGeral from './geral/CanalGeral';
import NotificacaoGeral from './geral/NotificacaoGeral';
import type { Canal, EraDoCanal, NotificacaoProps } from './tipos';

export interface CanalDaEra {
    /** A mesa da época, inteira. */
    Canal: Canal;
    /** O aviso de mensagem nova. */
    Notificacao: ComponentType<NotificacaoProps>;
    /** Falso quando a época ainda não tem canal próprio e a mesa usa o canal geral. */
    proprio: boolean;
}

/**
 * Um canal por época. 2005 e 2026 entram aqui quando os canais deles forem integrados (cada um cumpre o contrato `Canal`
 * de tipos.ts e exporta a própria Notificacao): é só acrescentar a linha. Enquanto isso a época usa o canal geral,
 * que lê as mesmas mensagens com as cores e a fonte dela.
 */
const CANAIS: Partial<Record<EraDoCanal, { Canal: Canal; Notificacao: ComponentType<NotificacaoProps> }>> = {
    1985: { Canal: Canal1985, Notificacao: Notificacao1985 },
};

export function canalDaEra(era: EraDoCanal): CanalDaEra {
    const proprio = CANAIS[era];

    return proprio ? { ...proprio, proprio: true } : { Canal: CanalGeral, Notificacao: NotificacaoGeral, proprio: false };
}
