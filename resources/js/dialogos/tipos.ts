/**
 * Tipos dos roteiros de docs/dialogos/<id>.json (esquema 2, ver docs/dialogos/README.md).
 * O Laravel valida o arquivo e entrega estes dados como prop do Inertia.
 */
import type { CenaDoRoteiro, EfeitoDeNo } from '../cutscenes/palco';

export type { CenaDoRoteiro, EfeitoDeNo, EfeitoVisual, EventoDePalco } from '../cutscenes/palco';

/** Cenas que existem como nós do arquivo; 'ida' é só a animação entre 'saida' e 'chegada'. */
export type CenaDeNo = Exclude<CenaDoRoteiro, 'ida'>;

export type Emocao =
    | 'neutro' | 'alegre' | 'animado' | 'curioso' | 'preocupado' | 'irritado' | 'orgulhoso' | 'nostalgico'
    | 'surpreso' | 'serio' | 'brincalhao' | 'cansado' | 'envergonhado' | 'triste' | 'aliviado' | 'pensativo'
    | 'desconfiado' | 'panico' | 'empolgado' | 'debochado' | 'sincero' | 'constrangido' | 'sonolento';

export type Tom = 'caloroso' | 'seco' | 'brincalhao' | 'curioso' | 'humilde' | 'confiante';

export type Midia = 'silhueta' | 'capa_de_livro' | 'logo' | 'pagina' | 'poster' | 'tela';

export type FalanteEspecial = 'narracao' | 'voce';

export interface Personagem {
    id: string;
    nome: string;
    papel?: string;
    cor: string; // #RRGGBB
    humor_padrao: Emocao;
    recorrente?: boolean;
    // O servidor não manda estas notas de direção ao navegador.
    voz?: string;
    bordao?: string;
    inspiracao?: string;
}

export interface EscolhaDoNo {
    texto: string;
    efeito: { tipo: 'tom'; valor: Tom };
    vai_para: string;
}

interface NoBase {
    id: string;
    cena: CenaDeNo;
    /** id de um personagem, 'narracao' ou 'voce'. */
    falante: string;
    emocao: Emocao;
    texto: string;
    /** Didascália. */
    acao?: string;
    /** Um efeito ou uma lista deles. */
    efeito?: EfeitoDeNo | EfeitoDeNo[];
    ref_tarefa?: string;
    /** Só nos cartões "Quem foi". */
    cartao?: string;
    midia?: Midia;
}

/** Nó que segue para outro; `vai_para: null` é o único nó final. */
export interface NoLinear extends NoBase {
    vai_para: string | null;
    escolhas?: undefined;
}

/** Nó com 2 ou 3 opções; não tem `vai_para`. */
export interface NoDeEscolha extends NoBase {
    escolhas: EscolhaDoNo[];
    vai_para?: undefined;
}

export type NoDoRoteiro = NoLinear | NoDeEscolha;

export interface QuemFoi {
    id: string;
    nome: string;
    aliases?: string[];
    anos: string;
    contribuicao: string;
    fonte: string; // URL http(s), validada no servidor
    vivo?: boolean | null;
    nos?: string[];
}

export interface Ambientacao {
    visual: string;
    sonora: string;
}

export interface Roteiro {
    id: string;
    tipo: 'abertura' | 'viagem' | 'ponte' | 'final';
    versao_esquema: 2;
    de_ano: number;
    para_ano: number;
    local: string;
    ambientacao?: Ambientacao;
    saida: { local: string; ambientacao?: Ambientacao };
    fase_origem?: number;
    /** Só nas pontes da versão 1: as épocas puladas. */
    pula?: Array<{ ano: number; linguagem: string; fase: number }>;
    referencia_tarefa?: string[];
    missao: { titulo: string; briefing_no: string; recompensa: { texto: string; no: string } } | null;
    gancho_proxima_fase: { tarefa: string; no: string; texto: string } | null;
    gag_da_epoca?: string;
    personagens: Personagem[];
    inicio: string;
    nos: NoDoRoteiro[];
    quem_foi: QuemFoi[];
    aviso_ficcional?: string;
}

export interface EscolhaFeita {
    no: string;
    indice: number;
}

/** Onde o jogador parou (prop `progresso` do Inertia). */
export interface ProgressoSalvo {
    no: string;
    escolhas: EscolhaFeita[];
    concluido: boolean;
}
