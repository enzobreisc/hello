/**
 * Catálogo visual dos personagens fictícios de docs/dialogos/*.json.
 *
 * A `cor` de cada personagem vem do roteiro (prop `cor` do Retrato) e pinta a
 * roupa. Aqui ficam só as coisas que não mudam entre arquivos: pele, cabelo,
 * formato do rosto, modelo de roupa e acessórios, todos fiéis à época em que a
 * pessoa aparece pela primeira vez.
 *
 * Pessoas reais NUNCA entram aqui. Elas aparecem só como CartaoMidia.
 */
import { hash } from './cores';

export type EstiloCabelo =
    | 'coque_lapis'
    | 'calvo_lados'
    | 'black_power'
    | 'permanente_rabinho'
    | 'penteado_lado'
    | 'rabo_longo'
    | 'liso_mechas'
    | 'escova_bob'
    | 'baguncado'
    | 'coque_cacheado'
    | 'coque_samurai'
    | 'chanel_mecha'
    | 'cacheado_curto'
    | 'puffs'
    | 'curto'
    | 'liso_medio';

export type EstiloRoupa =
    | 'blusa_ombreira'
    | 'camisa_bolso'
    | 'camiseta_gola'
    | 'blusa_gola_grande'
    | 'terno_gravata'
    | 'camiseta_ondas'
    | 'baby_look'
    | 'cardiga'
    | 'camiseta_pinguim'
    | 'moletom_cordao'
    | 'camisa_xadrez'
    | 'gola_alta'
    | 'moletom_capuz'
    | 'camiseta_estrela'
    | 'camiseta';

export type Acessorio =
    | 'oculos_grandes'
    | 'oculos_aro_grosso'
    | 'oculos_redondos'
    | 'oculos_hipster'
    | 'oculos_leitura'
    | 'lapis_orelha'
    | 'corrente'
    | 'fone_walkman'
    | 'brinco_argola'
    | 'headset_mic'
    | 'presilha_borboleta'
    | 'choker'
    | 'cracha_pendrive'
    | 'fone_sem_fio'
    | 'brinco_geometrico'
    | 'caneta_bolso'
    | 'presilhas_coloridas';

export type Pelos = 'bigode' | 'cavanhaque' | 'barba' | 'barba_rala';

export interface Aparencia {
    pele: string;
    cabelo: { estilo: EstiloCabelo; cor: string; destaque?: string };
    rosto: 'oval' | 'redondo' | 'quadrado' | 'longo';
    nariz: 'pequeno' | 'grande' | 'redondo';
    roupa: EstiloRoupa;
    acessorios: Acessorio[];
    pelos?: Pelos;
    /** Rugas leves e cabelo grisalho já vêm do estilo; isto só marca linhas de expressão. */
    idade: 'crianca' | 'adulto' | 'maduro';
    /** Ano em que o personagem aparece primeiro, para conferir anacronismo. */
    epoca: 1985 | 1989 | 2000 | 2005 | 2015 | 2026;
    /** Descrição curta para quem revisa a galeria. */
    descricao: string;
}

const PELE = {
    clara: '#F1C7A4',
    clara2: '#E8B48F',
    media: '#D49A72',
    dev: '#C98F6B',
    morena: '#AD7350',
    escura: '#7E4E33',
    retinta: '#5E3825',
};

export const PERSONAGENS: Record<string, Aparencia> = {
    dalva: {
        pele: PELE.clara2,
        cabelo: { estilo: 'coque_lapis', cor: '#6E6A66', destaque: '#A9A49E' },
        rosto: 'longo',
        nariz: 'pequeno',
        roupa: 'blusa_ombreira',
        acessorios: ['oculos_grandes'],
        idade: 'maduro',
        epoca: 1985,
        descricao: 'Coque grisalho com lápis espetado, óculos grandes de armação fina e blusa de ombreira.',
    },
    tadeu: {
        pele: PELE.morena,
        cabelo: { estilo: 'calvo_lados', cor: '#2E211A' },
        rosto: 'redondo',
        nariz: 'grande',
        roupa: 'camisa_bolso',
        acessorios: ['lapis_orelha', 'corrente'],
        pelos: 'bigode',
        idade: 'maduro',
        epoca: 1985,
        descricao: 'Calvo de lado, bigodão de balcão, camisa aberta com bolso, corrente e lápis na orelha.',
    },
    naldo: {
        pele: PELE.escura,
        cabelo: { estilo: 'black_power', cor: '#1E1612' },
        rosto: 'oval',
        nariz: 'redondo',
        roupa: 'camiseta_gola',
        acessorios: ['fone_walkman'],
        idade: 'adulto',
        epoca: 1985,
        descricao: 'Black power, camiseta de gola contrastante e fone de walkman de espuma laranja no pescoço.',
    },
    vania: {
        pele: PELE.media,
        cabelo: { estilo: 'permanente_rabinho', cor: '#3A2418' },
        rosto: 'oval',
        nariz: 'pequeno',
        roupa: 'blusa_gola_grande',
        acessorios: ['brinco_argola'],
        idade: 'adulto',
        epoca: 1989,
        descricao: 'Permanente volumoso com rabinho de lado e xuxinha, argolas grandes e blusa de gola larga.',
    },
    orestes: {
        pele: PELE.clara,
        cabelo: { estilo: 'penteado_lado', cor: '#B8B4AE' },
        rosto: 'quadrado',
        nariz: 'grande',
        roupa: 'terno_gravata',
        acessorios: ['oculos_aro_grosso', 'caneta_bolso'],
        pelos: 'bigode',
        idade: 'maduro',
        epoca: 1989,
        descricao: 'Grisalho penteado de lado, óculos de aro grosso, paletó, gravata e caneta no bolso.',
    },
    rubao: {
        pele: PELE.retinta,
        cabelo: { estilo: 'rabo_longo', cor: '#17110D' },
        rosto: 'quadrado',
        nariz: 'redondo',
        roupa: 'camiseta_ondas',
        acessorios: ['headset_mic'],
        pelos: 'cavanhaque',
        idade: 'adulto',
        epoca: 2000,
        descricao: 'Cabelo comprido preso, cavanhaque, headset de locutor e camiseta com ondas de rádio.',
    },
    kelly: {
        pele: PELE.clara2,
        cabelo: { estilo: 'liso_mechas', cor: '#5A3A22', destaque: '#E8C27A' },
        rosto: 'oval',
        nariz: 'pequeno',
        roupa: 'baby_look',
        acessorios: ['presilha_borboleta', 'choker'],
        idade: 'adulto',
        epoca: 2000,
        descricao: 'Liso com luzes, presilha de borboleta, gargantilha e baby look: agência de sites de 2000.',
    },
    marlene: {
        pele: PELE.media,
        cabelo: { estilo: 'escova_bob', cor: '#8A3B22' },
        rosto: 'redondo',
        nariz: 'redondo',
        roupa: 'cardiga',
        acessorios: ['oculos_leitura', 'brinco_argola'],
        idade: 'maduro',
        epoca: 2005,
        descricao: 'Escova ruiva armada, óculos de leitura com cordinha e cardigã de botão.',
    },
    gustavo: {
        pele: PELE.clara,
        cabelo: { estilo: 'baguncado', cor: '#6B4A2C' },
        rosto: 'longo',
        nariz: 'pequeno',
        roupa: 'camiseta_pinguim',
        acessorios: ['oculos_redondos', 'cracha_pendrive'],
        pelos: 'barba_rala',
        idade: 'adulto',
        epoca: 2005,
        descricao: 'Cabelo bagunçado, barba rala, óculos redondos, camiseta de pinguim e pen drive no cordão.',
    },
    bia: {
        pele: PELE.escura,
        cabelo: { estilo: 'coque_cacheado', cor: '#22160F' },
        rosto: 'oval',
        nariz: 'redondo',
        roupa: 'moletom_cordao',
        acessorios: ['oculos_hipster'],
        idade: 'adulto',
        epoca: 2015,
        descricao: 'Coque alto cacheado, óculos de armação grossa e moletom de cordão: startup de 2015.',
    },
    leo: {
        pele: PELE.dev,
        cabelo: { estilo: 'coque_samurai', cor: '#3B2A1E' },
        rosto: 'longo',
        nariz: 'pequeno',
        roupa: 'camisa_xadrez',
        acessorios: [],
        pelos: 'barba',
        idade: 'adulto',
        epoca: 2015,
        descricao: 'Coque samurai com lateral raspada, barba cheia e camisa xadrez de flanela.',
    },
    tania: {
        pele: PELE.morena,
        cabelo: { estilo: 'chanel_mecha', cor: '#1F1A18', destaque: '#C9C6C2' },
        rosto: 'oval',
        nariz: 'pequeno',
        roupa: 'gola_alta',
        acessorios: ['brinco_geometrico', 'fone_sem_fio'],
        idade: 'maduro',
        epoca: 2026,
        descricao: 'Chanel reto com mecha grisalha, gola alta, brinco geométrico e fone sem fio.',
    },
    caio: {
        pele: PELE.morena,
        cabelo: { estilo: 'cacheado_curto', cor: '#1E1612' },
        rosto: 'redondo',
        nariz: 'redondo',
        roupa: 'moletom_capuz',
        acessorios: ['fone_sem_fio'],
        idade: 'adulto',
        epoca: 2026,
        descricao: 'Cachos curtos com degradê, moletom de capuz largo e fone sem fio.',
    },
    lia: {
        pele: PELE.retinta,
        cabelo: { estilo: 'puffs', cor: '#1A120D' },
        rosto: 'redondo',
        nariz: 'pequeno',
        roupa: 'camiseta_estrela',
        acessorios: ['presilhas_coloridas'],
        idade: 'crianca',
        epoca: 2026,
        descricao: 'Doze anos: dois puffs com presilhas coloridas e camiseta de estrela.',
    },
    /** O jogador. Mesmo cabelo e pele do dev de costas (design/svg/dev-*.svg). */
    voce: {
        pele: PELE.dev,
        cabelo: { estilo: 'liso_medio', cor: '#4A2E1C' },
        rosto: 'oval',
        nariz: 'pequeno',
        roupa: 'camiseta',
        acessorios: [],
        idade: 'adulto',
        epoca: 1985,
        descricao: 'O dev do jogo, com o cabelo dos desenhos de costas.',
    },
};

/** Ids que não são gente desenhada como pessoa. */
export const ID_HELLO = 'hello';
export const ID_NARRACAO = 'narracao';

const CABELOS_SORTEIO: EstiloCabelo[] = ['curto', 'liso_medio', 'cacheado_curto', 'baguncado', 'escova_bob'];
const PELES_SORTEIO = Object.values(PELE);
const CORES_CABELO = ['#1E1612', '#3B2A1E', '#5A3A22', '#8A3B22', '#6E6A66'];

/**
 * Aparência de qualquer id. Ids que não estão no catálogo ganham uma aparência
 * genérica e estável (sempre a mesma para o mesmo id), para o jogo nunca quebrar
 * se o roteiro ganhar alguém novo antes do desenho.
 */
export function aparenciaDe(personagemId: string): Aparencia {
    const conhecido = PERSONAGENS[personagemId];
    if (conhecido) {
        return conhecido;
    }
    const h = hash(personagemId);
    return {
        pele: PELES_SORTEIO[h % PELES_SORTEIO.length],
        cabelo: {
            estilo: CABELOS_SORTEIO[(h >> 3) % CABELOS_SORTEIO.length],
            cor: CORES_CABELO[(h >> 6) % CORES_CABELO.length],
        },
        rosto: (['oval', 'redondo', 'quadrado', 'longo'] as const)[(h >> 9) % 4],
        nariz: (['pequeno', 'grande', 'redondo'] as const)[(h >> 11) % 3],
        roupa: 'camiseta',
        acessorios: [],
        idade: 'adulto',
        epoca: 2026,
        descricao: 'Aparência provisória sorteada pelo id (personagem sem desenho próprio).',
    };
}

export function temDesenhoProprio(personagemId: string): boolean {
    return personagemId === ID_HELLO || personagemId in PERSONAGENS;
}
