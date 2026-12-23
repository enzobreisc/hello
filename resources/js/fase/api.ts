import type { GuiaDaLinguagem, ModoDeJogo, PassoDoAgente, RespostaDaTentativa, ResumoDePistas, SolucaoComentada } from '../tipos';

/** Falhas que a tela trata de jeito diferente. */
export type TipoDeFalha = 'rede' | 'limite' | 'indisponivel' | 'sessao' | 'invalido' | 'servidor' | 'sem_tentativas' | 'travado' | 'selo';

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

export function cookie(nome: string): string | null {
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

async function post(url: string, corpo: unknown, aceitaStream = false): Promise<{ status: number; dados: Record<string, unknown>; cabecalhos: Headers; corpo: ReadableStream<Uint8Array> | null }> {
    let resposta: Response;
    try {
        resposta = await fetch(url, {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                Accept: aceitaStream ? 'application/x-ndjson, application/json' : 'application/json',
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                'X-XSRF-TOKEN': cookie('XSRF-TOKEN') ?? '',
            },
            body: JSON.stringify(corpo),
        });
    } catch {
        throw new FalhaDeApi('rede', 'Sem conexão com o servidor. Seu código continua aqui; tente de novo.');
    }
    if ((resposta.headers.get('Content-Type') ?? '').includes('application/x-ndjson') && resposta.body) {
        return { status: resposta.status, dados: {}, cabecalhos: resposta.headers, corpo: resposta.body };
    }
    let dados: Record<string, unknown> = {};
    try {
        dados = (await resposta.json()) as Record<string, unknown>;
    } catch {
        // Corpo vazio ou que não é JSON: o status basta.
    }
    return { status: resposta.status, dados, cabecalhos: resposta.headers, corpo: null };
}

export function mensagemDe(dados: Record<string, unknown>, padrao: string): string {
    const m = dados.mensagem ?? dados.message;
    return typeof m === 'string' && m !== '' ? m : padrao;
}

export function falhaComum(status: number, dados: Record<string, unknown>, cabecalhos: Headers): FalhaDeApi {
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

/** Um bloco do streaming (NDJSON): um passo do agente chegando, ou a resposta final. */
export type BlocoDeStream = { tipo: 'passo'; passo: PassoDoAgente } | { tipo: 'fim'; resposta: RespostaDaTentativa };

/** Lê o corpo em linhas JSON, entregando cada bloco assim que chega. Linhas quebradas são ignoradas. */
export async function lerStream(corpo: ReadableStream<Uint8Array>, aoChegar: (b: BlocoDeStream) => void): Promise<void> {
    const leitor = corpo.getReader();
    const decodificador = new TextDecoder();
    let resto = '';
    const processar = (linha: string) => {
        if (linha.trim() === '') return;
        try {
            aoChegar(JSON.parse(linha) as BlocoDeStream);
        } catch {
            // Linha incompleta ou corrompida: o próximo bloco segue normalmente.
        }
    };
    for (;;) {
        const { done, value } = await leitor.read();
        if (done) break;
        resto += decodificador.decode(value, { stream: true });
        const linhas = resto.split('\n');
        resto = linhas.pop() ?? '';
        linhas.forEach(processar);
    }
    processar(resto + decodificador.decode());
}

/**
 * Envia o código e devolve a correção: resultado por teste e o exemplo da fase. Se o servidor responder
 * em streaming (`application/x-ndjson`, como fará a fase de IA), `aoPasso` recebe cada passo do agente.
 */
export async function enviarTentativa(tarefa: string, codigo: string, chave: string, aoPasso?: (p: PassoDoAgente) => void, extra?: Record<string, unknown>): Promise<RespostaDaTentativa> {
    const { status, dados, cabecalhos, corpo } = await post(`/tarefas/${encodeURIComponent(tarefa)}/tentativas`, { codigo, chave, ...extra }, aoPasso !== undefined);
    if (status === 422 && dados.situacao === 'selo_invalido') {
        throw new FalhaDeApi('selo', mensagemDe(dados, 'Recarregue a página e tente de novo.'));
    }
    if (status === 422 && dados.situacao === 'sem_tentativas') {
        throw new FalhaDeApi('sem_tentativas', mensagemDe(dados, 'As tentativas desta etapa acabaram.'));
    }
    if (status === 503) {
        throw new FalhaDeApi('indisponivel', mensagemDe(dados, 'A correção desta fase não está disponível agora.'));
    }
    if ((status === 200 || status === 201) && corpo) {
        let final: RespostaDaTentativa | null = null;
        await lerStream(corpo, (b) => {
            if (b.tipo === 'passo') aoPasso?.(b.passo);
            else final = b.resposta;
        });
        if (final) return final;
        throw new FalhaDeApi('servidor', 'A resposta chegou incompleta. Tente de novo.');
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

/** Guarda o modo no servidor. Com `tarefa`, o servidor recusa (409) se a etapa dela já foi iniciada. */
export async function escolherModo(modo: ModoDeJogo, tarefa?: string): Promise<ModoDeJogo> {
    const { status, dados, cabecalhos } = await post('/modo', tarefa ? { modo, tarefa } : { modo });
    if (status === 200) {
        return modo;
    }
    if (status === 409) {
        throw new FalhaDeApi('travado', mensagemDe(dados, 'Vença esta etapa antes de trocar de modo.'));
    }
    throw falhaComum(status, dados, cabecalhos);
}

/** Pedido explícito da solução comentada (Fácil, depois de 5 falhas na etapa). O servidor confere tudo. */
export async function pedirSolucao(tarefa: string): Promise<SolucaoComentada> {
    const { status, dados, cabecalhos } = await post(`/tarefas/${encodeURIComponent(tarefa)}/solucao`, {});
    if (status === 200) {
        return dados as unknown as SolucaoComentada;
    }
    if (status === 403 || status === 404 || status === 409) {
        throw new FalhaDeApi('invalido', mensagemDe(dados, 'A solução comentada não está disponível agora.'));
    }
    throw falhaComum(status, dados, cabecalhos);
}

/** O guia da linguagem (Fácil e Normal). Null quando não existe para este modo. */
export async function buscarGuia(linguagem: string, tarefa?: string): Promise<GuiaDaLinguagem | null> {
    const consulta = tarefa ? `?tarefa=${encodeURIComponent(tarefa)}` : '';
    let resposta: Response;
    try {
        resposta = await fetch(`/guias/${encodeURIComponent(linguagem)}${consulta}`, { credentials: 'same-origin', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } });
    } catch {
        return null;
    }
    if (!resposta.ok) return null;
    try {
        const dados = (await resposta.json()) as { guia?: GuiaDaLinguagem };
        return dados.guia ?? null;
    } catch {
        return null;
    }
}
