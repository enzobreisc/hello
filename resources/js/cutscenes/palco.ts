import type { ComponentType } from 'react';

/**
 * Contrato entre o motor de diálogo (resources/js/dialogos) e os palcos animados.
 * O motor desenha a caixa de fala, as escolhas e os retratos por cima; o palco
 * desenha o cenário e reage aos eventos de cada nó de docs/dialogos/*.json.
 */
export type CenaDoRoteiro = 'saida' | 'ida' | 'chegada' | 'cartoes';

export interface EfeitoDeNo {
    tipo: 'som' | 'musica' | 'camera' | 'tela' | 'pausa' | 'objeto' | 'tremer' | 'zoom' | 'piscar' | 'interjeicao';
    valor: string;
}

/** Emitido pelo motor a cada nó mostrado. */
export interface EventoDePalco {
    no: string;
    cena: Exclude<CenaDoRoteiro, 'ida'>;
    falante: string | null; // id do personagem, 'narracao' ou 'voce'
    emocao: string | null;
    acao: string | null;
    efeitos: EfeitoDeNo[];
}

export interface PalcoProps {
    /** Em qual momento da viagem o palco está. 'ida' é a animação da viagem, sem diálogo. */
    cena: CenaDoRoteiro;
    /** Último nó mostrado pelo diálogo (null durante 'ida'). */
    evento: EventoDePalco | null;
    reduzirMovimento: boolean;
    /** O palco chama isto quando a animação de 'ida' termina (ou ao pular). */
    onIdaFim(): void;
}

/**
 * Efeitos de tela que podem ser desenhados por dois donos: o motor (Dialogo.tsx) ou o palco.
 * `camera` e `objeto` são sempre do palco; `som` também. Só estes quatro têm dois donos possíveis.
 */
export type EfeitoVisual = 'tremer' | 'piscar' | 'zoom' | 'interjeicao';

export const EFEITOS_VISUAIS: readonly EfeitoVisual[] = ['tremer', 'piscar', 'zoom', 'interjeicao'];

/** Quais efeitos o palco desenha por conta própria, no máximo por cena. */
export type CoberturaDoPalco = readonly EfeitoVisual[] | ((cena: CenaDoRoteiro) => readonly EfeitoVisual[]);

/**
 * Um palco é um componente com `cobre` opcional.
 *
 * DONO ÚNICO DOS EFEITOS `tremer`, `piscar`, `zoom` e `interjeicao`:
 * - O palco que declara `cobre` desenha esses efeitos (e só ele). O motor não desenha nada do que o
 *   palco declarou, nem a interjeição parada do movimento reduzido: o palco cuida dos dois jeitos.
 * - O palco sem `cobre` (o PalcoPadrao, ou um palco novo ainda sem os efeitos) deixa tudo com o motor,
 *   que treme e dá zoom na tela inteira, pisca e mostra a interjeição por cima.
 * - `cobre` pode variar por cena: um palco cuja cena 'cartoes' é só um fundo calmo, sem o quadro que
 *   desenha os efeitos, declara `[]` para ela e o motor assume.
 * - Declarar um efeito sem desenhá-lo some com ele; desenhá-lo sem declarar o desenha duas vezes.
 *   Os testes (cutscenes/palcos.test.tsx) conferem as duas coisas nos palcos reais.
 * A declaração fica no componente, não em PalcoProps, para a API de props não mudar.
 */
export type Palco = ComponentType<PalcoProps> & { cobre?: CoberturaDoPalco };

/** Palcos montados no Estagio (viagens 3 a 5, pontes e final): o Estagio desenha os quatro em todas as cenas. */
export const COBERTURA_DO_ESTAGIO: CoberturaDoPalco = EFEITOS_VISUAIS;

/** Palcos montados no Quadro (abertura, viagens 1 e 2): o Quadro desenha os quatro, menos nos cartões, que são só um fundo calmo. */
export const COBERTURA_DO_QUADRO: CoberturaDoPalco = (cena) => (cena === 'cartoes' ? [] : EFEITOS_VISUAIS);

/** Declara a cobertura de um palco (sem trocar o componente) e o devolve já com o tipo `Palco`. */
export function comCobertura(palco: ComponentType<PalcoProps>, cobre: CoberturaDoPalco): Palco {
    return Object.assign(palco, { cobre });
}

/** O que o palco desenha na cena dada. */
export function efeitosDoPalco(palco: { cobre?: CoberturaDoPalco } | undefined, cena: CenaDoRoteiro): readonly EfeitoVisual[] {
    const c = palco?.cobre;
    return typeof c === 'function' ? c(cena) : (c ?? []);
}
