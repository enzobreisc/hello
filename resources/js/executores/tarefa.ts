import type { RestricoesJs, ResultadoDoDesafio, SaidaDeExecucao, TesteDaTarefa } from './tipos';

/** O que o servidor entrega para uma tarefa que roda no navegador (GET /tarefas/{id}/casos). */
export interface CasosDoServidor {
    tarefa: string;
    versao: number;
    modo: 'facil' | 'normal' | 'dificil';
    tempo_ms: number;
    casos: string;
    testes: TesteDaTarefa[];
    restricoes: RestricoesJs | null;
    selo: string;
    conta_no_ranking: boolean;
}

export class FalhaDeCasos extends Error {}

export async function pedirCasos(tarefa: string): Promise<CasosDoServidor> {
    let resposta: Response;
    try {
        resposta = await fetch(`/tarefas/${encodeURIComponent(tarefa)}/casos`, { credentials: 'same-origin', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } });
    } catch {
        throw new FalhaDeCasos('Sem conexão com o servidor. Seu código continua aqui; tente de novo.');
    }
    if (resposta.status === 401 || resposta.status === 419) throw new FalhaDeCasos('Sua sessão expirou. Recarregue a página para continuar.');
    if (!resposta.ok) throw new FalhaDeCasos('Não foi possível carregar os testes desta tarefa agora.');
    try {
        return (await resposta.json()) as CasosDoServidor;
    } catch {
        throw new FalhaDeCasos('Os testes desta tarefa chegaram quebrados. Tente de novo.');
    }
}

/** O que vai para o servidor depois da execução: só a forma de progresso, sem a saída do console. */
export interface ResultadoParaEnviar {
    selo: string;
    resultados: Array<{ id: string; passou: boolean; mensagem: string | null }>;
    desafio: { passou: boolean; mensagens: string[] } | null;
}

export function paraEnviar(casos: CasosDoServidor, saida: SaidaDeExecucao): ResultadoParaEnviar {
    const violados: ResultadoDoDesafio[] = saida.desafio.filter((d) => !d.passou);
    return {
        selo: casos.selo,
        resultados: saida.resultados.map((r) => ({ id: r.id, passou: r.passou, mensagem: r.mensagem })),
        desafio: casos.restricoes ? { passou: violados.length === 0, mensagens: violados.map((d) => `${d.descricao}: ${d.mensagem ?? ''}`.slice(0, 280)) } : null,
    };
}
