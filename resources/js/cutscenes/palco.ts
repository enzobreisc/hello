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

export type Palco = ComponentType<PalcoProps>;
