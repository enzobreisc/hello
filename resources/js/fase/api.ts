import type { RespostaDaTentativa, ResumoDePistas } from '../tipos';

/** Falhas que a tela trata de jeito diferente. */
export type TipoDeFalha = 'rede' | 'limite' | 'indisponivel' | 'sessao' | 'invalido' | 'servidor';

export class FalhaDeApi extends Error {
    constructor(
        public readonly tipo: TipoDeFalha,
        mensagem: string,
        /** Segundos até poder tentar de novo (limite). */
        public readonly esperar: number | null = null,
        public readonly dicas: ResumoDePistas | null = null,
    ) {
        super(mensagem);
        this.name = 'FalhaDeApi';
    }
}

function cookie(nome: string): string | null {
    for (const parte of document.cookie.split('; ')) {
        const [chave, ...resto] = parte.split('=');
        if (chave === nome) {
            return decodeURIComponent(resto.join('='));
        }
    }
    return null;
}

/** Uma chave nova por envio: o servidor ignora o segundo envio com a mesma chave. */
export function novaChave(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

async function post(url: string, corpo: unknown): Promise<{ status: number; dados: Record<string, unknown>; cabecalhos: Headers }> {
    let resposta: Response;
    try {
        resposta = await fetch(url, {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                'X-XSRF-TOKEN': cookie('XSRF-TOKEN') ?? '',
            },
            body: JSON.stringify(corpo),
        });
    } catch {
        throw new FalhaDeApi('rede', 'Sem conexão com o servidor. Seu código continua aqui; tente de novo.');
    }
    let dados: Record<string, unknown> = {};
    try {
        dados = (await resposta.json()) as Record<string, unknown>;
    } catch {
        // Corpo vazio ou que não é JSON: o status basta.
    }
    return { status: resposta.status, dados, cabecalhos: resposta.headers };
}

function mensagemDe(dados: Record<string, unknown>, padrao: string): string {
    const m = dados.mensagem ?? dados.message;
    return typeof m === 'string' && m !== '' ? m : padrao;
}

function falhaComum(status: number, dados: Record<string, unknown>, cabecalhos: Headers): FalhaDeApi {
    if (status === 429) {
        const espera = Number.parseInt(cabecalhos.get('Retry-After') ?? '', 10);
        const segundos = Number.isFinite(espera) && espera > 0 ? espera : 30;
        return new FalhaDeApi('limite', `Muitos envios seguidos. Espere ${segundos} s e tente de novo.`, segundos);
    }
    if (status === 401 || status === 419) {
        return new FalhaDeApi('sessao', 'Sua sessão expirou. Recarregue a página para continuar.');
    }
    if (status === 422) {
        return new FalhaDeApi('invalido', mensagemDe(dados, 'O servidor não aceitou este código.'));
    }
    return new FalhaDeApi('servidor', mensagemDe(dados, 'O servidor falhou ao corrigir. Tente de novo em instantes.'));
}

/** Envia o código e devolve a correção: resultado por teste e o exemplo da fase. */
export async function enviarTentativa(tarefa: string, codigo: string, chave: string): Promise<RespostaDaTentativa> {
    const { status, dados, cabecalhos } = await post(`/tarefas/${encodeURIComponent(tarefa)}/tentativas`, { codigo, chave });
    if (status === 503) {
        throw new FalhaDeApi('indisponivel', mensagemDe(dados, 'A correção desta fase não está disponível agora.'));
    }
    if (status === 200 || status === 201) {
        return dados as unknown as RespostaDaTentativa;
    }
    throw falhaComum(status, dados, cabecalhos);
}

export async function pedirPista(tarefa: string): Promise<{ nivel: number; dicas: ResumoDePistas }> {
    const { status, dados, cabecalhos } = await post(`/tarefas/${encodeURIComponent(tarefa)}/pistas`, {});
    if (status === 201) {
        return dados as unknown as { nivel: number; dicas: ResumoDePistas };
    }
    if (status === 409 || status === 404 || (status === 422 && dados.erro)) {
        throw new FalhaDeApi('invalido', mensagemDe(dados, 'Não foi possível liberar a pista.'), null, (dados.dicas as ResumoDePistas | undefined) ?? null);
    }
    throw falhaComum(status, dados, cabecalhos);
}
