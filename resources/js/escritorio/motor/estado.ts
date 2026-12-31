import type { MensagemDeTarefa } from '../../canais/tipos';
import { ehTraco } from '../../fase/reprodutor';
import type { RespostaDaTentativa } from '../../tipos';
import type { EscritorioDoServidor, EstadoDeVisibilidade, NpcDoEscritorio, ObjetoDoEscritorio } from '../tipos';
import { distancia } from './grafo';
import type { Grafo, Ponto } from './grafo';

/**
 * O que o escritório mostra é derivado do que o jogo já sabe (progresso, mensagens, resposta da última tentativa).
 * Nada aqui decide tarefa, etapa, pista ou ponto: só o que aparece e onde.
 */

export interface ContextoDoEscritorio {
    conteudo: EscritorioDoServidor;
    tarefaId: string;
    /** A conversa da tarefa atual, em ordem de chegada. */
    mensagens: readonly MensagemDeTarefa[];
    lidas: ReadonlySet<string>;
    feitas: number;
    total: number;
    /** Falso só quando a mesa existe e a mensagem de fechamento ainda não foi lida. */
    fechamentoLido: boolean;
}

const doRemetente = (m: MensagemDeTarefa) => m.de.id !== 'voce';

/** As mensagens do remetente deste objeto (canal e remetente certos), na ordem em que chegaram. */
export function mensagensDoObjeto(o: ObjetoDoEscritorio, mensagens: readonly MensagemDeTarefa[]): MensagemDeTarefa[] {
    if (o.tipo !== 'canal' || !o.canal || !o.de) return [];
    return mensagens.filter((m) => doRemetente(m) && m.canal === o.canal && o.de!.includes(m.de.id));
}

export function naoLidasDoObjeto(o: ObjetoDoEscritorio, mensagens: readonly MensagemDeTarefa[], lidas: ReadonlySet<string>): number {
    return mensagensDoObjeto(o, mensagens).filter((m) => !lidas.has(m.id)).length;
}

/** A conversa que o objeto abre: a primeira mensagem ainda não lida; se tudo foi lido, a última. Nada = null. */
export function mensagemParaAbrir(o: ObjetoDoEscritorio, mensagens: readonly MensagemDeTarefa[], lidas: ReadonlySet<string>): MensagemDeTarefa | null {
    const deles = mensagensDoObjeto(o, mensagens);
    return deles.find((m) => !lidas.has(m.id)) ?? deles[deles.length - 1] ?? null;
}

/**
 * Os NPCs que escrevem no canal de um objeto abrem a conversa pelo objeto do canal: o que o JSON liga a ele (`abre`)
 * ou, sem isso, o primeiro canal em que o remetente escreve.
 */
export function objetoDoCanalDoNpc(conteudo: EscritorioDoServidor, npc: NpcDoEscritorio): ObjetoDoEscritorio | null {
    if (!npc.remetente) return null;
    if (npc.abre) {
        const ligado = conteudo.objetos.find((o) => o.id === npc.abre && o.tipo === 'canal' && o.de?.includes(npc.remetente!));
        if (ligado) return ligado;
    }
    return conteudo.objetos.find((o) => o.tipo === 'canal' && o.de?.includes(npc.remetente!)) ?? null;
}

/** As falas de um segredo: as do próprio objeto ou, sem elas, as do bloco `segredo` da época. */
export function falasDoSegredo(conteudo: EscritorioDoServidor, o: ObjetoDoEscritorio): string[] {
    return o.falas && o.falas.length > 0 ? o.falas : conteudo.segredo.falas;
}

const CALENDARIO_NEUTRO = { andamento: '{feitas} de {total} tarefas feitas. Faltam {faltam}.', fechada: '{feitas} de {total} tarefas feitas. A fase está fechada.' };

/** O que o calendário diz: o texto da época (ou o neutro) com {feitas}, {total} e {faltam} no lugar. */
export function textoDoCalendario(conteudo: EscritorioDoServidor, feitas: number, total: number): string {
    const modelo = conteudo.calendario ?? CALENDARIO_NEUTRO;
    return (feitas >= total ? modelo.fechada : modelo.andamento)
        .replaceAll('{feitas}', String(feitas))
        .replaceAll('{total}', String(total))
        .replaceAll('{faltam}', String(Math.max(0, total - feitas)));
}

/** O nome de quem entrega a lembrança (o NPC que o JSON indica), ou null se o dado não bater. */
export function nomeDeQuemEntrega(conteudo: EscritorioDoServidor): string | null {
    return conteudo.npcs.find((n) => n.id === conteudo.lembranca.quem)?.nome ?? null;
}

export function portaLiberada(c: ContextoDoEscritorio): boolean {
    return c.feitas >= c.total && c.total > 0 && c.fechamentoLido;
}

function estadoVale(estado: EstadoDeVisibilidade, liberada: boolean): boolean {
    return estado === 'porta_aberta' ? liberada : !liberada;
}

/** Os objetos que existem agora: a lembrança só depois que a porta abre, o Hello só nas tarefas que têm Passeio, o NPC que já foi embora, nunca depois dela, e o objeto com `some_quando`/`so_quando` conforme o estado da porta. */
export function objetosVisiveis(c: ContextoDoEscritorio): ObjetoDoEscritorio[] {
    const liberada = portaLiberada(c);
    const foram = new Set(c.conteudo.npcs.filter((n) => n.sai_ao_fechar).map((n) => n.objeto));
    return c.conteudo.objetos.filter((o) => {
        if (liberada && foram.has(o.id)) return false;
        if (o.some_quando && estadoVale(o.some_quando, liberada)) return false;
        if (o.so_quando && !estadoVale(o.so_quando, liberada)) return false;
        if (o.tipo === 'lembranca') return liberada;
        if (o.tipo === 'passeio') return c.conteudo.passeio_tarefas.includes(c.tarefaId);
        return true;
    });
}

/** Distância pelo chão, em waypoints, do dev até o ponto onde cada objeto se usa; empate pelo número do objeto. */
export function ordenarPorProximidade(objetos: readonly ObjetoDoEscritorio[], grafo: Grafo, devEm: string): ObjetoDoEscritorio[] {
    const origem = grafo.pontos.get(devEm);
    const de = (o: ObjetoDoEscritorio): number => {
        const p: Ponto | undefined = grafo.pontos.get(o.para);
        return origem && p ? distancia(origem, p) : Infinity;
    };
    return [...objetos].sort((a, b) => de(a) - de(b) || a.numero - b.numero);
}

export type ResultadoDaTentativa = 'passou' | 'falhou' | 'nenhuma';

export function resultadoDaTentativa(resposta: RespostaDaTentativa | null): ResultadoDaTentativa {
    if (!resposta) return 'nenhuma';
    return resposta.concluida ? 'passou' : 'falhou';
}

export function falaDoNpc(npc: NpcDoEscritorio, resultado: ResultadoDaTentativa, temNovidade: boolean): string {
    const reacao = npc.reacoes[resultado];
    return temNovidade && resultado === 'nenhuma' ? npc.bordao : reacao;
}

export interface FolhaDaImpressora {
    tentativa: number | null;
    linhas: string[];
}

/**
 * O que a impressora imprime: só o que a resposta da última tentativa desta tarefa já trouxe (a saída do programa e,
 * se houver, o AX final). Sem resposta, ou com resposta de outra tarefa, não imprime nada.
 */
export function saidaDaTentativa(resposta: RespostaDaTentativa | null, tarefaId: string, tentativas: number | null): FolhaDaImpressora | null {
    if (!resposta || resposta.tarefa !== tarefaId) return null;
    const traco = ehTraco(resposta.exemplo) ? resposta.exemplo : null;
    const linhas: string[] = [];
    const saida = traco?.final?.saida ?? '';
    if (saida.trim() !== '') linhas.push(...saida.replace(/\r/g, '').trimEnd().split('\n'));
    const ax = traco?.final?.registradores?.AX;
    if (typeof ax === 'number') linhas.push(`AX=${(ax & 0xffff).toString(16).toUpperCase().padStart(4, '0')}`);
    if (traco && linhas.length === 0) linhas.push('(nada impresso)');
    if (!traco && linhas.length === 0) {
        linhas.push(resposta.concluida ? 'Aprovado.' : 'Sem saída: o programa não rodou até o fim.');
    }
    return { tentativa: tentativas, linhas };
}

export function textoDoSelo(naoLidas: number): string {
    return naoLidas === 1 ? '1 mensagem nova' : `${naoLidas} mensagens novas`;
}
