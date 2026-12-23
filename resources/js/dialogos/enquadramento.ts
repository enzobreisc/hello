/**
 * Direção de câmera das conversas: quem está em cena, para onde cada um olha e qual é o plano.
 * Tudo sai do roteiro e do caminho já percorrido; o palco só diz onde cada pessoa fica
 * (cutscenes/comum/conversa.tsx). Puro, para ser testado sem navegador.
 */
import { efeitosDoNo } from './roteiro';
import type { Emocao, NoDoRoteiro, Roteiro } from './tipos';

/**
 * - `geral`: plano aberto, sem ninguém em destaque (narração).
 * - `dupla`: as duas pessoas em cena, frente a frente.
 * - `fala`: aproxima de quem fala (momento sincero, ou uma pessoa só).
 * - `reacao`: a câmera fica em quem escuta enquanto o outro fala (susto, bronca, piada).
 * - `tela`: o Hello fala; a tela do PC vem para a frente.
 * - `ombro`: você fala; a câmera passa por cima do seu ombro até quem escuta.
 * - `objeto`: o close de um objeto toma a tela; as pessoas abrem espaço.
 */
export type Plano = 'geral' | 'dupla' | 'fala' | 'reacao' | 'tela' | 'ombro' | 'objeto';

export type Olhar = 'esquerda' | 'direita' | 'frente';

export interface AtorDaCena {
    id: string;
    nome: string;
    cor: string;
    emocao: Emocao;
    /** Quem o ator olha: outro ator, 'hello' (a tela), 'voce' (a câmera) ou null (para a frente). */
    olhaPara: string | null;
}

export interface Enquadramento {
    plano: Plano;
    /** Em quem a câmera mira, na ordem de importância. */
    alvos: string[];
    /** Pessoas em cena, na ordem em que entraram (no máximo duas). Recado gravado não entra: toca na tela. */
    atores: AtorDaCena[];
    /** Quem fala: id do personagem, 'voce', 'narracao'. */
    falante: string;
}

/** Hello é o PC: está sempre em cena, desenhado pelo palco. */
const HELLO = 'hello';
const ESPECIAIS = new Set(['narracao', 'voce', HELLO]);
const MAX_ATORES = 2;

/** Emoções que pedem close em quem fala: o momento sincero não divide a tela. */
const INTIMAS = new Set<Emocao>(['sincero', 'triste', 'nostalgico', 'envergonhado']);

/** Emoções que pedem plano de reação: o susto e a bronca valem pelo rosto de quem ouve. */
const PROVOCAM = new Set<Emocao>(['panico', 'irritado', 'surpreso', 'debochado', 'brincalhao']);

/** Como quem escuta reage ao tom de quem fala. Sem entrada, mantém a última pose dele. */
const REACAO: Partial<Record<Emocao, Emocao>> = {
    panico: 'preocupado',
    irritado: 'constrangido',
    surpreso: 'curioso',
    brincalhao: 'alegre',
    debochado: 'desconfiado',
    triste: 'sincero',
    sincero: 'aliviado',
    orgulhoso: 'orgulhoso',
    empolgado: 'animado',
};

/** "de um arquivo de 1985": voz gravada que toca no PC, não pessoa na sala. */
const RECADO = /de um arquivo de \d{4}/i;

/** O efeito `camera` do roteiro pode pedir um plano pelo nome. */
const PEDIDOS: Array<[RegExp, Plano]> = [
    [/rea[cç][aã]o/i, 'reacao'],
    [/frente a frente|lado a lado|os dois|as duas/i, 'dupla'],
    [/ombro/i, 'ombro'],
    [/plano (aberto|geral)/i, 'geral'],
];

export function ehRecado(no: Pick<NoDoRoteiro, 'acao'>): boolean {
    return !!no.acao && RECADO.test(no.acao);
}

/**
 * Enquadramento do nó `atual`, dado o caminho percorrido nesta cena (ids, sem o atual).
 * Entra em cena quem fala; fica quem falou por último; sai quem não fala há mais tempo.
 */
export function enquadrar(roteiro: Roteiro, caminhoDaCena: readonly NoDoRoteiro[], atual: NoDoRoteiro): Enquadramento {
    const pessoas = new Map(roteiro.personagens.map((p) => [p.id, p]));
    const nos = [...caminhoDaCena, atual];
    const efeitos = efeitosDoNo(atual);

    if (atual.cena === 'cartoes') {
        return { plano: 'geral', alvos: [], atores: [], falante: atual.falante };
    }

    // Quem está em cena: os últimos que falaram de corpo presente; o recado só enquanto toca.
    const ordem: string[] = [];
    const ultimaEmocao = new Map<string, Emocao>();
    for (const no of nos) {
        if (ESPECIAIS.has(no.falante) || !pessoas.has(no.falante)) continue;
        ultimaEmocao.set(no.falante, no.emocao);
        if (ehRecado(no)) continue;
        const i = ordem.indexOf(no.falante);
        if (i >= 0) ordem.splice(i, 1);
        ordem.push(no.falante);
    }
    let presentes = ordem.slice(-MAX_ATORES);
    // Quem chegou primeiro fica à esquerda: a ordem de entrada é a ordem no palco.
    presentes = ordem.filter((id) => presentes.includes(id));

    const recado = ehRecado(atual) && pessoas.has(atual.falante) ? atual.falante : null;
    const falante = atual.falante;
    const outro = (id: string) => presentes.find((p) => p !== id) ?? null;

    const atores: AtorDaCena[] = presentes.map((id) => {
        const p = pessoas.get(id)!;
        const fala = id === falante;
        let olhaPara: string | null;
        if (falante === HELLO) olhaPara = HELLO;
        else if (falante === 'voce') olhaPara = 'voce';
        else if (fala) olhaPara = outro(id) ?? 'voce';
        else if (recado) olhaPara = HELLO;
        else olhaPara = ESPECIAIS.has(falante) ? (outro(id) ?? 'voce') : falante;

        const propria = ultimaEmocao.get(id) ?? p.humor_padrao;
        const emocao = fala ? atual.emocao : (REACAO[atual.emocao] && !ESPECIAIS.has(falante) ? REACAO[atual.emocao]! : propria);
        return { id, nome: p.nome, cor: p.cor, emocao, olhaPara };
    });

    // Plano
    const pedido = efeitos.find((e) => e.tipo === 'camera')?.valor ?? '';
    const pedidoPlano = PEDIDOS.find(([re]) => re.test(pedido))?.[1];
    const ouvinte = ESPECIAIS.has(falante) ? null : outro(falante);

    let plano: Plano;
    let alvos: string[];
    if (efeitos.some((e) => e.tipo === 'objeto')) {
        plano = 'objeto';
        alvos = [];
    } else if (pedidoPlano && !(pedidoPlano === 'reacao' && !jaFalouNaCena(caminhoDaCena, falante))) {
        plano = pedidoPlano;
        alvos = pedidoPlano === 'reacao' && ouvinte ? [ouvinte, falante] : pedidoPlano === 'dupla' ? presentes : [falante];
    } else if (falante === 'narracao') {
        plano = 'geral';
        alvos = [];
    } else if (falante === HELLO) {
        plano = 'tela';
        alvos = [HELLO];
    } else if (falante === 'voce') {
        plano = 'ombro';
        alvos = presentes.slice(-1);
    } else if (recado) {
        // voz gravada de outra época: toca no PC, e o balão sai da tela
        plano = 'tela';
        alvos = [HELLO];
    } else if (ouvinte && !jaFalouNaCena(caminhoDaCena, falante)) {
        // quem acaba de entrar precisa ser visto entrando: os dois no quadro
        plano = 'dupla';
        alvos = presentes;
    } else if (ouvinte && PROVOCAM.has(atual.emocao) && (efeitos.some((e) => e.tipo === 'interjeicao' || e.tipo === 'tremer') || atual.emocao === 'panico')) {
        plano = 'reacao';
        alvos = [ouvinte, falante];
    } else if (!ouvinte || INTIMAS.has(atual.emocao)) {
        plano = 'fala';
        alvos = [falante];
    } else {
        plano = 'dupla';
        alvos = presentes;
    }

    return { plano, alvos, atores, falante };
}

function jaFalouNaCena(caminho: readonly NoDoRoteiro[], id: string): boolean {
    return caminho.some((n) => n.falante === id && !ehRecado(n));
}

/** Os nós já passados na mesma cena do nó atual, na ordem. */
export function caminhoDaCena(historico: readonly string[], nos: ReadonlyMap<string, NoDoRoteiro>, atual: NoDoRoteiro): NoDoRoteiro[] {
    const caminho: NoDoRoteiro[] = [];
    for (let i = historico.length - 1; i >= 0; i--) {
        const no = nos.get(historico[i]);
        if (!no || no.cena !== atual.cena) break;
        caminho.unshift(no);
    }
    return caminho;
}
