// Acorda o servidor gratuito do Render: pinga /saude até o Laravel responder.
// Sem dependências, porque esta página é estática (GitHub Pages) e não passa por build.

export const SERVIDOR = 'https://hello-mlfb.onrender.com';

/**
 * @param {object} opcoes
 * @param {string} [opcoes.servidor] endereço do jogo, sem barra no fim
 * @param {typeof fetch} [opcoes.buscar] fetch (trocado nos testes)
 * @param {number} [opcoes.intervaloMs] pausa entre tentativas
 * @param {number} [opcoes.demoraMs] depois disso, avisa que está demorando mais que o normal
 * @param {(estado: 'tentando' | 'demorando') => void} [opcoes.aoMudar]
 * @param {AbortSignal} [opcoes.sinal]
 * @returns {Promise<boolean>} verdadeiro quando o servidor respondeu; falso se o sinal cancelou
 */
export async function acordar({ servidor = SERVIDOR, buscar = fetch, intervaloMs = 3000, demoraMs = 90_000, aoMudar = () => {}, sinal } = {}) {
    const inicio = Date.now();
    let demorando = false;
    aoMudar('tentando');
    while (!sinal?.aborted) {
        try {
            const r = await buscar(`${servidor}/saude`, { cache: 'no-store', credentials: 'omit', mode: 'cors', signal: sinal });
            if (r.ok) return true;
        } catch {
            /* dormindo, acordando ou sem rede: tenta de novo */
        }
        if (!demorando && Date.now() - inicio > demoraMs) {
            demorando = true;
            aoMudar('demorando');
        }
        await new Promise((ok) => setTimeout(ok, intervaloMs));
    }
    return false;
}
