/**
 * O aviso de conquista nova. Quem recebe a lista do servidor (a resposta de `POST /escritorio/{fase}/marcos`) chama
 * `avisarConquistas`; o componente `AvisoDeConquista` escuta e mostra. Nada aqui decide conquista: só repassa o que o
 * servidor já concedeu.
 */
export interface ConquistaNova {
    codigo: string;
    titulo: string;
}

export const EVENTO_DE_CONQUISTA = 'hello:conquistas';

/** Só aceita o formato esperado: texto simples, de tamanho limitado. O resto é descartado. */
export function conquistasValidas(lista: unknown): ConquistaNova[] {
    if (!Array.isArray(lista)) return [];
    return lista
        .filter((c): c is ConquistaNova => !!c && typeof c.codigo === 'string' && typeof c.titulo === 'string' && c.titulo.trim() !== '')
        .map((c) => ({ codigo: c.codigo.slice(0, 60), titulo: c.titulo.slice(0, 80) }));
}

export function avisarConquistas(lista: unknown): void {
    const novas = conquistasValidas(lista);
    if (novas.length === 0 || typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent<ConquistaNova[]>(EVENTO_DE_CONQUISTA, { detail: novas }));
}

function tokenXsrf(): string {
    const m = /(?:^|; )XSRF-TOKEN=([^;]*)/.exec(typeof document === 'undefined' ? '' : document.cookie);
    return m ? decodeURIComponent(m[1]) : '';
}

/**
 * Manda em lote os objetos visitados e avisa das conquistas que o servidor concedeu. Falha em silêncio: é só enfeite,
 * nunca atrapalha o jogo. Quem chama é o lote do escritório (`escritorio/motor/marcos.ts`). Com `saindo`, o pedido segue
 * mesmo que a página se feche (`keepalive`).
 */
export async function enviarMarcos(fase: number, objetos: string[], saindo = false): Promise<void> {
    try {
        const r = await fetch(`/escritorio/${encodeURIComponent(String(fase))}/marcos`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-XSRF-TOKEN': tokenXsrf() },
            body: JSON.stringify({ objetos }),
            keepalive: saindo,
        });
        if (!r.ok) return;
        const corpo: unknown = await r.json();
        avisarConquistas((corpo as { conquistas_novas?: unknown })?.conquistas_novas);
    } catch {
        /* sem rede: sem aviso */
    }
}
