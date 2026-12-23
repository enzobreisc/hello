/**
 * Corta, dentro do Web Worker, o que o código do jogador poderia usar para falar com o mundo:
 * rede, armazenamento e criação de outros workers. O worker nunca teve DOM nem a página.
 * Rodar uma vez, DEPOIS de carregar o que precisa de rede (o binário do PHP).
 */
export function isolarWorker(escopo: Record<string, unknown> = globalThis as unknown as Record<string, unknown>): string[] {
    const cortados: string[] = [];
    const nomes = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches', 'Worker', 'SharedWorker', 'BroadcastChannel', 'navigator', 'localStorage', 'sendBeacon', 'WebTransport', 'RTCPeerConnection'];
    for (const nome of nomes) {
        try {
            Object.defineProperty(escopo, nome, { value: undefined, writable: false, configurable: false });
            cortados.push(nome);
        } catch {
            try {
                (escopo as Record<string, unknown>)[nome] = undefined;
                cortados.push(nome);
            } catch {
                // Não existe neste ambiente.
            }
        }
    }
    return cortados;
}
