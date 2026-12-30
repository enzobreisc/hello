import { createContext, useContext } from 'react';

/**
 * O que a página do código precisa saber quando o escritório está ligado: o "Fechar a fase" do editor dá lugar à porta
 * do escritório (a viagem é o clique na porta). Sem provedor (flag desligado), é null e a página é a da versão 1.
 */
export interface ContextoDoEscritorio {
    /** Volta ao escritório (e, com a fase fechada, à porta). */
    irAoEscritorio: () => void;
}

export const ContextoDoEscritorioReact = createContext<ContextoDoEscritorio | null>(null);

export function useEscritorioDaFase(): ContextoDoEscritorio | null {
    return useContext(ContextoDoEscritorioReact);
}
