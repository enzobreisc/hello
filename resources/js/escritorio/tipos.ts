/** O contrato de docs/escritorios/<ano>.json como chega na prop `escritorio` de /fase/{n} (app/Escritorio). */

export interface Area {
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface Waypoint {
    id: string;
    x: number;
    y: number;
}

export type TipoDeObjeto = 'editor' | 'canal' | 'npc' | 'guia' | 'saida' | 'calendario' | 'lembranca' | 'segredo' | 'passeio' | 'porta' | 'pordentro';

export interface ObjetoDoEscritorio {
    id: string;
    numero: number;
    tipo: TipoDeObjeto;
    rotulo: string;
    descricao: string;
    /** A frase que o leitor de tela ouve quando o dev chega: "Você está no telefone." */
    chegada: string;
    area: Area;
    /** O waypoint onde o dev para para usar o objeto. */
    para: string;
    /** Tecla de 1 a 9; os pontos sem tecla se alcançam por Tab, setas e pela lista. */
    atalho: number | null;
    canal?: string;
    de?: string[];
    guia?: string;
    npc?: string;
    /** Só no `segredo`: as falas deste objeto. Sem elas, vale o bloco `segredo` da época. */
    falas?: string[];
    /** Some da cena, da lista e dos atalhos enquanto o estado vale (só segredo, guia e saída). */
    some_quando?: EstadoDeVisibilidade;
    /** Só existe enquanto o estado vale. Não vem junto com `some_quando`. */
    so_quando?: EstadoDeVisibilidade;
}

/** `porta_aberta`: 5/5 e fechamento lido, o mesmo momento em que a arte troca para o cenário de dezembro. */
export type EstadoDeVisibilidade = 'porta_aberta' | 'porta_trancada';

export interface NpcDoEscritorio {
    id: string;
    objeto: string;
    nome: string;
    remetente: string | null;
    bordao: string;
    reacoes: { nenhuma: string; passou: string; falhou: string };
    /** O objeto de canal que este NPC abre (quando o remetente escreve em mais de um). Sem ele, o primeiro canal dele. */
    abre?: string;
    /** O NPC já foi embora quando a porta abre: some da cena e da lista. */
    sai_ao_fechar?: boolean;
}

export interface EscritorioDoServidor {
    ano: number;
    fase: number;
    titulo: string;
    descricao_da_cena: string;
    /** `piso` (#RRGGBB): a cor do chão na borda de baixo; no desktop, ela preenche o que sobra do palco sob a cena. */
    cena: { largura: number; altura: number; recorte_celular: number; piso?: string };
    /** `escala` (0,5 a 1): o tamanho do dev na cena, em torno da âncora (os pés). Sem ele, 1. */
    dev: { ancora: [number, number]; inicio: string; escala?: number };
    waypoints: Waypoint[];
    ligacoes: [string, string][];
    objetos: ObjetoDoEscritorio[];
    npcs: NpcDoEscritorio[];
    segredo: { objeto: string; falas: string[] };
    porta: { objeto: string; fechamento: string; trancada: string; sem_fechamento: string; aberta: string };
    /** O texto do calendário, com {feitas}, {total} e {faltam}. Sem ele, um texto neutro. */
    calendario?: { andamento: string; fechada: string };
    /** `quem` é o id do NPC que entrega; `folha` mostra frente e verso, `peca` um objeto só (o verso é opcional). */
    lembranca: { objeto: string; quem: string; formato: 'folha' | 'peca'; fala: string; frente: string; verso?: string };
    /** As tarefas que têm Passeio: o objeto do Hello só se oferece nelas. */
    passeio_tarefas: string[];
    /** Os ids que o POST de marcos aceita nesta fase (sem o prefixo `obj-`). Sem eles, nada é marcado. */
    marcaveis?: string[];
}
