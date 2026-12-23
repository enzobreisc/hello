import type { ComponentType } from 'react';

import { Canal1985, Notificacao1985 } from './1985';
import { Canal1989, Notificacao1989 } from './1989';
import { Canal2000, Notificacao2000 } from './2000';
import { Canal2005, Notificacao as Balao2005 } from './2005';
import { Canal2015, Notificacao2015 } from './2015';
import { programaDe } from './2005/conversa';
import { Canal2026, Notificacao as Aviso2026 } from './2026';
import CanalGeral from './geral/CanalGeral';
import NotificacaoGeral from './geral/NotificacaoGeral';
import { createElement } from 'react';

import { resumo } from './1985/texto';
import type { Canal, EraDoCanal, NotificacaoProps } from './tipos';

/** Os avisos de 2005 e 2026 têm props próprias; estas duas pontes põem os dois no contrato comum. */
const Notificacao2005: ComponentType<NotificacaoProps> = ({ mensagem: m, reduzirMovimento, onAbrir, onFechar }) =>
    createElement(Balao2005, {
        programa: programaDe(m),
        titulo: `Nova mensagem de ${m.de.nome}`,
        texto: m.assunto ?? resumo(m.corpo, 80),
        reduzirMovimento,
        onAbrir: () => onAbrir(m.id),
        onFechar: () => onFechar?.(),
    });

const Notificacao2026: ComponentType<NotificacaoProps> = ({ mensagem, reduzirMovimento, onAbrir, onFechar }) =>
    createElement(Aviso2026, { mensagem, nomeDoJogador: '', reduzirMovimento, onAbrir, onDispensar: onFechar });

export interface CanalDaEra {
    /** A mesa da época, inteira. */
    Canal: Canal;
    /** O aviso de mensagem nova. */
    Notificacao: ComponentType<NotificacaoProps>;
    /** Falso quando a época ainda não tem canal próprio e a mesa usa o canal geral. */
    proprio: boolean;
}

/**
 * Um canal por época. Cada um cumpre o contrato `Canal` de tipos.ts e exporta a própria Notificacao. Época sem linha
 * aqui usa o canal geral, que lê as mesmas mensagens com as cores e a fonte dela.
 */
const CANAIS: Partial<Record<EraDoCanal, { Canal: Canal; Notificacao: ComponentType<NotificacaoProps> }>> = {
    1985: { Canal: Canal1985, Notificacao: Notificacao1985 },
    1989: { Canal: Canal1989, Notificacao: Notificacao1989 },
    2000: { Canal: Canal2000, Notificacao: Notificacao2000 },
    2005: { Canal: Canal2005, Notificacao: Notificacao2005 },
    2015: { Canal: Canal2015, Notificacao: Notificacao2015 },
    2026: { Canal: Canal2026, Notificacao: Notificacao2026 },
};

export function canalDaEra(era: number): CanalDaEra {
    const proprio = CANAIS[era as EraDoCanal];

    return proprio ? { ...proprio, proprio: true } : { Canal: CanalGeral, Notificacao: NotificacaoGeral, proprio: false };
}
