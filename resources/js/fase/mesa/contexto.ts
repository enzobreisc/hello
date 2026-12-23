import { createContext, useContext } from 'react';

import type { EstadoDaMesa } from './useMesa';

/** A mesa da fase para quem a página já não passa props (o enunciado). Sem provedor (testes antigos, fase sem mensagens), é null. */
export const ContextoDaMesa = createContext<EstadoDaMesa | null>(null);

export function useMesaDaFase(): EstadoDaMesa | null {
    return useContext(ContextoDaMesa);
}
