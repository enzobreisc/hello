import { lazy } from 'react';
import type { ComponentType } from 'react';

import CanalGeral from './geral/CanalGeral';
import NotificacaoGeral from './geral/NotificacaoGeral';
import type { Canal, EraDoCanal, NotificacaoProps } from './tipos';

/** O que o pacote de uma época entrega: a mesa e o aviso, já no contrato comum. */
export interface ModuloDoCanal {
    Canal: Canal;
    Notificacao: ComponentType<NotificacaoProps>;
}

/**
 * Um import dinâmico por época: cada canal vira um pacote próprio e só desce quando a fase daquela época abre.
 * O canal e o aviso vêm do mesmo pacote.
 */
const CARREGAR: Record<EraDoCanal, () => Promise<ModuloDoCanal>> = {
    1985: () => import('./1985').then((m) => ({ Canal: m.Canal1985, Notificacao: m.Notificacao1985 })),
    1989: () => import('./1989').then((m) => ({ Canal: m.Canal1989, Notificacao: m.Notificacao1989 })),
    2000: () => import('./2000').then((m) => ({ Canal: m.Canal2000, Notificacao: m.Notificacao2000 })),
    2005: () => import('./2005/contrato'),
    2015: () => import('./2015').then((m) => ({ Canal: m.Canal2015, Notificacao: m.Notificacao2015 })),
    2026: () => import('./2026/contrato'),
};

/** Cor do tampo da mesa de cada época: aparece na folga de baixo (onde ficam os controles) e enquanto o pacote desce. */
export const FUNDO_DA_MESA: Record<EraDoCanal, string> = {
    1985: '#8a5a34',
    1989: '#7d6140',
    2000: '#8fb3bf',
    2005: '#9c6b45',
    2015: '#d5d8db',
    2026: '#4a4360',
};

const pedidos = new Map<EraDoCanal, Promise<ModuloDoCanal>>();

function eraDoCanal(era: number): EraDoCanal | null {
    return era in CARREGAR ? (era as EraDoCanal) : null;
}

/** Começa a baixar o canal da época (a fase chama ao abrir, antes da mesa precisar dele). Repetir não baixa de novo. */
export function carregarCanal(era: number): Promise<ModuloDoCanal> | null {
    const e = eraDoCanal(era);
    if (e === null) return null;
    let p = pedidos.get(e);
    if (!p) {
        p = CARREGAR[e]();
        pedidos.set(e, p);
    }

    return p;
}

export interface CanalDaEra extends ModuloDoCanal {
    /** Falso quando a época ainda não tem canal próprio e a mesa usa o canal geral. */
    proprio: boolean;
    /** Cor que a mesa mostra enquanto o pacote da época chega. */
    fundo: string;
}

/**
 * Os componentes preguiçosos são criados uma vez, aqui, e não a cada chamada: um `lazy()` novo a cada render seria um
 * componente novo, que desmonta e espera de novo (a tela piscaria).
 */
const PREGUICOSOS = Object.fromEntries(
    (Object.keys(CARREGAR) as unknown as EraDoCanal[]).map((chave) => {
        const era = Number(chave) as EraDoCanal;
        const entrada: CanalDaEra = {
            Canal: lazy(() => carregarCanal(era)!.then((m) => ({ default: m.Canal }))),
            Notificacao: lazy(() => carregarCanal(era)!.then((m) => ({ default: m.Notificacao }))),
            proprio: true,
            fundo: FUNDO_DA_MESA[era],
        };

        return [era, entrada];
    }),
) as Record<EraDoCanal, CanalDaEra>;

const GERAL: CanalDaEra = { Canal: CanalGeral, Notificacao: NotificacaoGeral, proprio: false, fundo: 'var(--hello-cor-fundo-cena, #07090d)' };

/**
 * Um canal por época. Cada um cumpre o contrato `Canal` de tipos.ts e exporta a própria Notificacao. Época sem linha
 * aqui usa o canal geral, que lê as mesmas mensagens com as cores e a fonte dela. Sempre devolve o mesmo objeto para a
 * mesma época.
 */
export function canalDaEra(era: number): CanalDaEra {
    const e = eraDoCanal(era);

    return e === null ? GERAL : PREGUICOSOS[e];
}
