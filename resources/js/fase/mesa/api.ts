import { cookie } from '../api';
import type { MensagemDeTarefa } from '../../canais/tipos';

async function enviar(metodo: 'POST' | 'PATCH', url: string, corpo: unknown): Promise<Record<string, unknown> | null> {
    try {
        const r = await fetch(url, {
            method: metodo,
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                'X-XSRF-TOKEN': cookie('XSRF-TOKEN') ?? '',
            },
            body: JSON.stringify(corpo),
        });
        return r.ok ? ((await r.json()) as Record<string, unknown>) : null;
    } catch {
        // A mesa é conforto: sem rede, a leitura só não fica guardada.
        return null;
    }
}

export function marcarLidas(conversa: string, ids: string[]): Promise<unknown> {
    return enviar('POST', '/mensagens/lidas', { conversa, ids });
}

/** Devolve a conversa como o servidor a vê agora (com a réplica do remetente, se houver), ou null se não deu. */
export async function guardarResposta(conversa: string, mensagem: string, resposta: string): Promise<MensagemDeTarefa[] | null> {
    const r = await enviar('POST', `/mensagens/${encodeURIComponent(mensagem)}/resposta`, { conversa, resposta });
    return r && Array.isArray(r.mensagens) ? (r.mensagens as MensagemDeTarefa[]) : null;
}

export async function guardarNome(nome: string): Promise<string | null> {
    const r = await enviar('PATCH', '/jogador/nome', { nome });
    return r && typeof r.nome === 'string' ? r.nome : null;
}
