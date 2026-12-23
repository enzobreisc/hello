import type { MensagemDeTarefa } from '../../tipos';

/**
 * Conversas de exemplo para a bancada e os testes. Se docs/mensagens/*.json existir (o contrato da
 * direção v2), as de lá valem; senão, ficam as fixtures desta pasta, no mesmo formato.
 */
const daDoc = import.meta.glob<unknown>('../../../../../docs/mensagens/*.json', { eager: true, import: 'default' });
const locais = import.meta.glob<unknown>('./mensagens/*.json', { eager: true, import: 'default' });

function lista(x: unknown): MensagemDeTarefa[] {
    if (Array.isArray(x)) return x as MensagemDeTarefa[];
    if (x && typeof x === 'object' && Array.isArray((x as { mensagens?: unknown }).mensagens)) return (x as { mensagens: MensagemDeTarefa[] }).mensagens;
    return [];
}

function porNome(arquivos: Record<string, unknown>): Record<string, MensagemDeTarefa[]> {
    const saida: Record<string, MensagemDeTarefa[]> = {};
    for (const [caminho, conteudo] of Object.entries(arquivos)) {
        const nome = caminho.split('/').pop()!.replace(/\.json$/, '');
        const ms = lista(conteudo);
        if (ms.length) saida[nome] = ms;
    }
    return saida;
}

/** Só as fixtures desta pasta: os testes usam estas, para não quebrar quando docs/mensagens mudar. */
export const LOCAIS: Record<string, MensagemDeTarefa[]> = porNome(locais);

/** Para a bancada: docs/mensagens por cima das locais. */
export const CONVERSAS: Record<string, MensagemDeTarefa[]> = { ...LOCAIS, ...porNome(daDoc) };
export const ORIGEM_DAS_CONVERSAS = Object.keys(daDoc).length ? 'docs/mensagens' : 'fixtures locais';
