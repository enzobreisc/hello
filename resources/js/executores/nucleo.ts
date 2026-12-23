import { Ambiente, SaidaDeConsole } from './ambiente';
import type { Nativos } from './ambiente';
import { contarLinhasDeCodigo, palavraDeEscape, proibidasNoTexto, usaImport } from './analise';
import { Falha } from './relogio';
import { LIMITE_DE_MENSAGEM } from './tipos';
import type { EntradaDeExecucao, ResultadoDoDesafio, ResultadoDoTeste, RestricoesJs, SaidaDeExecucao } from './tipos';

export interface Ganchos {
    /** Antes de cada teste (o anfitrião rearma o relógio de 2 s). */
    inicio?: (id: string) => void;
    /** Depois de cada teste, com as linhas novas do console. */
    teste?: (resultado: ResultadoDoTeste, saida: string[]) => void;
    agora?: () => number;
}

type Caso = (t: Ambiente) => unknown;

function cortar(texto: string): string {
    return texto.length > LIMITE_DE_MENSAGEM ? `${texto.slice(0, LIMITE_DE_MENSAGEM)}…` : texto;
}

function mensagemDoErro(e: unknown): string {
    if (e instanceof Falha) return cortar(e.message);
    if (e instanceof RangeError && /call stack/i.test(e.message)) return 'Estouro de pilha: o código chamou a si mesmo fundo demais.';
    return cortar(`O código lançou um erro: ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`);
}

/** Roda os casos do servidor (texto JS) contra o código do jogador. Um Ambiente novo por teste. */
export async function executarCasos(entrada: EntradaDeExecucao, nativos: Nativos, ganchos: Ganchos = {}): Promise<SaidaDeExecucao> {
    const agora = ganchos.agora ?? (() => Date.now());
    const inicio = agora();
    const saida = new SaidaDeConsole();
    const resultados: ResultadoDoTeste[] = [];
    const finalizar = (erroDeCodigo: string | null, desafio: ResultadoDoDesafio[] = [], interrompido = false): SaidaDeExecucao => ({
        resultados,
        desafio,
        saida: saida.truncada ? [...saida.linhas, '… (saída cortada)'] : saida.linhas,
        erroDeCodigo,
        duracaoMs: agora() - inicio,
        interrompido,
    });
    const falharTudo = (motivo: string): SaidaDeExecucao => {
        for (const t of entrada.testes) {
            const r = { id: t.id, nome: t.nome, passou: false, mensagem: cortar(motivo) };
            resultados.push(r);
            ganchos.teste?.(r, []);
        }
        return finalizar(motivo);
    };

    // Antes de rodar qualquer coisa: o que o executor nunca aceita.
    if (usaImport(entrada.codigo)) return falharTudo('A palavra "import" não é aceita aqui: o código roda isolado e não carrega nada de fora.');
    const escape = palavraDeEscape(entrada.codigo);
    if (escape !== null) return falharTudo(`"${escape}" está bloqueado neste executor: o código roda sem rede, sem página e sem armazenamento.`);

    // Os casos do servidor: cada um se registra com caso(id, função).
    const casos = new Map<string, Caso>();
    try {
        new nativos.Function('caso', entrada.casos)((id: string, f: Caso) => casos.set(id, f));
    } catch (e) {
        return falharTudo(`Os casos de teste não carregaram: ${mensagemDoErro(e)}`);
    }

    // O código do jogador roda uma vez, sozinho, para pegar erro de sintaxe e mostrar o que ele imprime.
    try {
        new Ambiente(nativos, entrada.codigo, saida).prepararCodigo();
    } catch (e) {
        return falharTudo(mensagemDoErro(e));
    }

    const medidas: Record<string, number> = {};
    const violacoes = new Set<string>();
    const anotar = (nome: string, valor: number) => {
        medidas[nome] = Math.max(medidas[nome] ?? 0, valor);
    };

    for (const teste of entrada.testes) {
        ganchos.inicio?.(teste.id);
        const caso = casos.get(teste.id);
        const linhasAntes = saida.linhas.length;
        let resultado: ResultadoDoTeste;
        if (!caso) {
            resultado = { id: teste.id, nome: teste.nome, passou: false, mensagem: 'Este teste ainda não foi escrito.' };
        } else {
            // O console só fica ligado no primeiro run do código inteiro; os testes rodam em silêncio.
            const t = new Ambiente(nativos, entrada.codigo, null);
            try {
                await caso(t);
                resultado = { id: teste.id, nome: teste.nome, passou: true, mensagem: null };
            } catch (e) {
                resultado = { id: teste.id, nome: teste.nome, passou: false, mensagem: mensagemDoErro(e) };
            }
            try {
                // Deixa tudo acabar para ver o que sobra (um setInterval esquecido nunca acaba).
                await t.relogio.avancar(10_000);
            } catch {
                // Timers demais: o que sobrou conta como timer pendente, logo abaixo.
            }
            anotar('timersSimultaneos', t.relogio.picoDoJogador);
            anotar('timersCriados', t.relogio.criadosPeloJogador);
            anotar('timersPendentesFinal', t.relogio.pendentesDoJogador);
            anotar('pedidosPorUrl', t.rede.maximoPorUrl);
            anotar('escritasDeHtml', t.documento.escritasDeHtml);
            for (const v of t.violacoes) violacoes.add(v);
            for (const [nome, valor] of Object.entries(t.metricas)) anotar(nome, valor);
        }
        resultados.push(resultado);
        ganchos.teste?.(resultado, saida.linhas.slice(linhasAntes));
    }

    const desafio = entrada.restricoes ? avaliarDesafio(entrada.restricoes, entrada.codigo, medidas, violacoes) : [];
    return finalizar(null, desafio);
}

function item(chave: string, descricao: string, ok: boolean, falha: string): ResultadoDoDesafio {
    return { chave, descricao, passou: ok, mensagem: ok ? null : falha };
}

/** As restrições do modo Difícil medidas durante os testes e no texto do código. */
export function avaliarDesafio(r: RestricoesJs, codigo: string, medidas: Record<string, number>, violacoes: Set<string>): ResultadoDoDesafio[] {
    const saida: ResultadoDoDesafio[] = [];
    const m = (nome: string) => medidas[nome] ?? 0;
    if (typeof r.max_linhas_codigo === 'number') {
        const linhas = contarLinhasDeCodigo(codigo);
        saida.push(item('max_linhas_codigo', `No máximo ${r.max_linhas_codigo} linhas de código (sem comentários e linhas em branco)`, linhas <= r.max_linhas_codigo, `Seu código tem ${linhas} linhas.`));
    }
    if (Array.isArray(r.funcoes_proibidas) && r.funcoes_proibidas.length > 0) {
        const noTexto = proibidasNoTexto(codigo, r.funcoes_proibidas);
        const rodou = r.funcoes_proibidas.filter((nome) => violacoes.has(nome) || (nome === 'innerHTML' && m('escritasDeHtml') > 0));
        const usadas = [...new Set([...noTexto, ...rodou])];
        saida.push(item('funcoes_proibidas', `Sem usar ${r.funcoes_proibidas.join(', ')}`, usadas.length === 0, `Você usou ${usadas.join(', ')}, que este desafio proíbe.`));
    }
    const limite = (chave: keyof RestricoesJs, medida: string, descricao: (n: number) => string, falha: (v: number, n: number) => string) => {
        const n = r[chave];
        if (typeof n !== 'number') return;
        saida.push(item(chave, descricao(n), m(medida) <= n, falha(m(medida), n)));
    };
    limite('max_timers_simultaneos', 'timersSimultaneos', (n) => `No máximo ${n} timer pendente ao mesmo tempo`, (v) => `Chegou a ${v} timers pendentes juntos.`);
    limite('timers_pendentes_final', 'timersPendentesFinal', (n) => (n === 0 ? 'Nenhum timer sobrando no fim' : `No máximo ${n} timers sobrando no fim`), (v) => `Sobraram ${v} timers pendentes.`);
    limite('timers_criados_pelo_jogador', 'timersCriados', (n) => (n === 0 ? 'Nenhum timer criado por você' : `No máximo ${n} timers criados por você`), (v) => `Seu código criou ${v} timers.`);
    limite('max_pedidos_por_url', 'pedidosPorUrl', (n) => `No máximo ${n} pedidos por endereço`, (v) => `Um mesmo endereço foi pedido ${v} vezes.`);
    limite('max_redesenhos_sem_mudanca', 'redesenhosSemMudanca', (n) => (n === 0 ? 'Nenhum redesenho sem mudança' : `No máximo ${n} redesenhos sem mudança`), (v) => `Houve ${v} redesenhos sem o estado mudar.`);
    limite('ouvintes_finais', 'ouvintesFinais', (n) => (n === 0 ? 'Nenhum ouvinte sobrando' : `No máximo ${n} ouvintes sobrando`), (v) => `Sobraram ${v} ouvintes depois de destruir().`);
    limite('max_fotos_simultaneas', 'fotosSimultaneas', (n) => `No máximo ${n} fotos ao mesmo tempo`, (v) => `Chegaram a ${v} fotos ao mesmo tempo.`);
    limite('pedidos_com_termo_vazio', 'pedidosComTermoVazio', (n) => (n === 0 ? 'Nenhum pedido com o termo vazio' : `No máximo ${n} pedidos com o termo vazio`), (v) => `Houve ${v} pedidos com o termo vazio.`);
    // Zero em max_tarefas_simultaneas quer dizer "o limite do próprio teste"; só aperta quando for positivo.
    if (typeof r.max_tarefas_simultaneas === 'number' && r.max_tarefas_simultaneas > 0) {
        limite('max_tarefas_simultaneas', 'tarefasSimultaneas', (n) => `No máximo ${n} tarefas ao mesmo tempo`, (v) => `Chegaram a ${v} tarefas juntas.`);
    }
    return saida;
}
