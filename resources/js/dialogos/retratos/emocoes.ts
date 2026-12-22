/**
 * As 23 poses de `emocao` (docs/dialogos/README.md) como dados.
 * Cada pose diz como ficam olhos, sobrancelhas, boca, cabeça, braços e os
 * "extras" de mangá (gota, rubor, zzz…). A 96 px quem carrega a leitura são
 * os extras e o gesto; olhos e boca confirmam.
 */
export const EMOCOES = [
    'neutro',
    'alegre',
    'animado',
    'curioso',
    'preocupado',
    'irritado',
    'orgulhoso',
    'nostalgico',
    'surpreso',
    'serio',
    'brincalhao',
    'cansado',
    'envergonhado',
    'triste',
    'aliviado',
    'pensativo',
    'desconfiado',
    'panico',
    'empolgado',
    'debochado',
    'sincero',
    'constrangido',
    'sonolento',
] as const;

export type Emocao = (typeof EMOCOES)[number];

export function ehEmocao(valor: string): valor is Emocao {
    return (EMOCOES as readonly string[]).includes(valor);
}

/** Desenho do olho. `ponto` é o olho-feijão padrão. */
export type TipoOlho =
    | 'ponto' // feijão escuro com brilho
    | 'arregalado' // branco grande e pupila pequena
    | 'feliz' // arco ^
    | 'fechado' // arco para baixo, calmo
    | 'meio' // pálpebra pesada pela metade
    | 'estreito' // fenda
    | 'estrela' // brilho de empolgação
    | 'piscadela'; // olho esquerdo do jogador aberto, o outro fechado

export type TipoBoca =
    | 'leve' // sorriso discreto
    | 'sorriso'
    | 'sorrisao' // aberta, com língua
    | 'reta'
    | 'triste'
    | 'o' // pequena e redonda
    | 'grito' // oval grande
    | 'torta' // sorriso de canto
    | 'onda' // tremida
    | 'dentes' // careta com dentes
    | 'lingua' // sorriso com língua de fora
    | 'bocejo'
    | 'biquinho';

export type Extra =
    | 'rubor'
    | 'gota' // gota de suor na têmpora
    | 'suor' // várias gotas (pânico)
    | 'lagrima'
    | 'zzz'
    | 'brilho' // estrelinhas
    | 'raiva' // marca de veia
    | 'interrogacao'
    | 'exclamacao'
    | 'choque' // linhas de impacto
    | 'sombra' // linhas de desânimo na testa
    | 'olheiras'
    | 'bolha' // balão de lembrança
    | 'reticencias'
    | 'sopro' // nuvenzinha de alívio
    | 'nota'; // notinha musical

export type Gesto =
    | 'nenhum'
    | 'aceno'
    | 'punho_cima'
    | 'maos_ao_alto'
    | 'maos_cintura'
    | 'bracos_cruzados'
    | 'mao_queixo'
    | 'punho'
    | 'maos_abertas'
    | 'polegar'
    | 'cafe'
    | 'maos_juntas'
    | 'mao_nuca'
    | 'maos_rosto'
    | 'enxuga_testa'
    | 'aponta'
    | 'mao_peito';

/** Animação de corpo inteiro, além da respiração. */
export type Movimento = 'nenhum' | 'pulo' | 'tremor' | 'balanco' | 'cochilo';

export interface Pose {
    olho: TipoOlho;
    /** Para onde as pupilas olham, em unidades do desenho (±3). */
    olhar: [number, number];
    /** Sobrancelhas: altura (negativo sobe) e ângulo em graus (positivo = bravo, ponta de dentro desce). */
    sobrancelha: { dy: number; angulo: number; assimetria?: number };
    boca: TipoBoca;
    extras: Extra[];
    gesto: Gesto;
    /** Inclinação da cabeça em graus e deslocamento vertical. */
    cabeca: { inclina: number; dy: number };
    /** Afundamento do corpo (cansado, triste). */
    corpoDy: number;
    movimento: Movimento;
    /** Tom de pele: corado de raiva ou pálido de susto. */
    tom?: 'corado' | 'palido';
}

const P = (p: Partial<Pose> & Pick<Pose, 'olho' | 'boca'>): Pose => ({
    olhar: [0, 0],
    sobrancelha: { dy: 0, angulo: 0 },
    extras: [],
    gesto: 'nenhum',
    cabeca: { inclina: 0, dy: 0 },
    corpoDy: 0,
    movimento: 'nenhum',
    ...p,
});

export const POSES: Record<Emocao, Pose> = {
    neutro: P({ olho: 'ponto', boca: 'leve' }),
    alegre: P({
        olho: 'feliz',
        boca: 'sorrisao',
        sobrancelha: { dy: -3, angulo: -4 },
        extras: ['rubor', 'nota'],
        gesto: 'aceno',
        cabeca: { inclina: -5, dy: 0 },
    }),
    animado: P({
        olho: 'arregalado',
        boca: 'sorrisao',
        sobrancelha: { dy: -5, angulo: -6 },
        extras: ['exclamacao'],
        gesto: 'punho_cima',
        movimento: 'pulo',
    }),
    curioso: P({
        olho: 'ponto',
        olhar: [2, -2],
        boca: 'o',
        sobrancelha: { dy: -2, angulo: 0, assimetria: -6 },
        extras: ['interrogacao'],
        cabeca: { inclina: 9, dy: 0 },
    }),
    preocupado: P({
        olho: 'ponto',
        olhar: [-1, 1],
        boca: 'onda',
        sobrancelha: { dy: -2, angulo: -16 },
        extras: ['gota', 'sombra'],
        gesto: 'maos_juntas',
    }),
    irritado: P({
        olho: 'estreito',
        boca: 'dentes',
        sobrancelha: { dy: 3, angulo: 22 },
        extras: ['raiva'],
        gesto: 'punho',
        tom: 'corado',
        movimento: 'tremor',
    }),
    orgulhoso: P({
        olho: 'feliz',
        boca: 'sorriso',
        sobrancelha: { dy: -4, angulo: 8 },
        extras: ['brilho'],
        gesto: 'maos_cintura',
        cabeca: { inclina: -4, dy: -3 },
    }),
    nostalgico: P({
        olho: 'meio',
        olhar: [-2, -3],
        boca: 'leve',
        sobrancelha: { dy: -1, angulo: -10 },
        extras: ['bolha'],
        gesto: 'mao_peito',
        cabeca: { inclina: -8, dy: 0 },
    }),
    surpreso: P({
        olho: 'arregalado',
        boca: 'grito',
        sobrancelha: { dy: -8, angulo: -4 },
        extras: ['exclamacao', 'choque'],
        gesto: 'maos_abertas',
        cabeca: { inclina: 0, dy: -3 },
        movimento: 'pulo',
    }),
    serio: P({
        olho: 'ponto',
        boca: 'reta',
        sobrancelha: { dy: 3, angulo: 8 },
        gesto: 'bracos_cruzados',
    }),
    brincalhao: P({
        olho: 'piscadela',
        boca: 'lingua',
        sobrancelha: { dy: -3, angulo: 0, assimetria: 6 },
        extras: ['brilho'],
        gesto: 'polegar',
        cabeca: { inclina: 7, dy: 0 },
        movimento: 'balanco',
    }),
    cansado: P({
        olho: 'meio',
        olhar: [0, 2],
        boca: 'onda',
        sobrancelha: { dy: 2, angulo: -10 },
        extras: ['olheiras', 'sombra'],
        gesto: 'cafe',
        cabeca: { inclina: 5, dy: 3 },
        corpoDy: 3,
    }),
    envergonhado: P({
        olho: 'feliz',
        olhar: [0, 2],
        boca: 'onda',
        sobrancelha: { dy: -2, angulo: -14 },
        extras: ['rubor', 'gota'],
        gesto: 'maos_juntas',
        cabeca: { inclina: 8, dy: 2 },
    }),
    triste: P({
        olho: 'ponto',
        olhar: [0, 2],
        boca: 'triste',
        sobrancelha: { dy: -1, angulo: -20 },
        extras: ['lagrima', 'sombra'],
        cabeca: { inclina: 0, dy: 4 },
        corpoDy: 3,
    }),
    aliviado: P({
        olho: 'fechado',
        boca: 'sorriso',
        sobrancelha: { dy: -3, angulo: -12 },
        extras: ['sopro', 'gota'],
        gesto: 'enxuga_testa',
        cabeca: { inclina: -6, dy: 0 },
    }),
    pensativo: P({
        olho: 'ponto',
        olhar: [3, -3],
        boca: 'biquinho',
        sobrancelha: { dy: 0, angulo: 4, assimetria: -5 },
        extras: ['reticencias'],
        gesto: 'mao_queixo',
        cabeca: { inclina: -6, dy: 0 },
    }),
    desconfiado: P({
        olho: 'estreito',
        olhar: [3, 0],
        boca: 'torta',
        sobrancelha: { dy: 1, angulo: 10, assimetria: 9 },
        gesto: 'bracos_cruzados',
        cabeca: { inclina: 6, dy: 0 },
    }),
    panico: P({
        olho: 'arregalado',
        boca: 'grito',
        sobrancelha: { dy: -7, angulo: -20 },
        extras: ['suor', 'choque'],
        gesto: 'maos_rosto',
        tom: 'palido',
        movimento: 'tremor',
    }),
    empolgado: P({
        olho: 'estrela',
        boca: 'sorrisao',
        sobrancelha: { dy: -6, angulo: -6 },
        extras: ['brilho', 'exclamacao'],
        gesto: 'maos_ao_alto',
        movimento: 'pulo',
    }),
    debochado: P({
        olho: 'meio',
        olhar: [-2, 0],
        boca: 'torta',
        sobrancelha: { dy: -2, angulo: 6, assimetria: -10 },
        gesto: 'aponta',
        cabeca: { inclina: -7, dy: -2 },
        movimento: 'balanco',
    }),
    sincero: P({
        olho: 'ponto',
        boca: 'leve',
        sobrancelha: { dy: -2, angulo: -10 },
        extras: ['rubor'],
        gesto: 'mao_peito',
    }),
    constrangido: P({
        olho: 'ponto',
        olhar: [-3, 0],
        boca: 'dentes',
        sobrancelha: { dy: -2, angulo: -14 },
        extras: ['gota'],
        gesto: 'mao_nuca',
        cabeca: { inclina: -6, dy: 0 },
    }),
    sonolento: P({
        olho: 'fechado',
        boca: 'bocejo',
        sobrancelha: { dy: 2, angulo: -6 },
        extras: ['zzz'],
        cabeca: { inclina: 10, dy: 3 },
        corpoDy: 2,
        movimento: 'cochilo',
    }),
};

export function poseDe(emocao: string): Pose {
    return ehEmocao(emocao) ? POSES[emocao] : POSES.neutro;
}
