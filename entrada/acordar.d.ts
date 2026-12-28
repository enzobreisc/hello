export const SERVIDOR: string;
export function acordar(opcoes?: {
    servidor?: string;
    buscar?: typeof fetch;
    intervaloMs?: number;
    demoraMs?: number;
    aoMudar?: (estado: 'tentando' | 'demorando') => void;
    sinal?: AbortSignal;
}): Promise<boolean>;
