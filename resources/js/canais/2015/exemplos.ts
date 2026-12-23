import type { MensagemDeTarefa } from '../tipos';

/**
 * As conversas de 2015 escritas em docs/mensagens (js-1 a js-5). Servem à bancada e aos testes; o jogo recebe
 * as mensagens pelas props do canal. Ficam só as cinco mensagens base: réplicas e variantes de fechamento (`respondeA`) não entram.
 */
const arquivos = import.meta.glob<{ default: MensagemDeTarefa[] }>('/docs/mensagens/js-*.json', { eager: true });

export const CONVERSAS_2015: Record<string, MensagemDeTarefa[]> = Object.fromEntries(
    Object.entries(arquivos)
        .map(([caminho, mod]) => [caminho.replace(/^.*\//, '').replace('.json', ''), mod.default.filter((m) => m.respondeA === undefined)] as const)
        .sort(([a], [b]) => a.localeCompare(b)),
);

export function conversa(tarefa: string): MensagemDeTarefa[] {
    const lista = CONVERSAS_2015[tarefa];
    if (!lista) throw new Error(`Sem mensagens para ${tarefa} em docs/mensagens`);
    return lista;
}
