import type { ModoDeJogo } from '../tipos';

export const MODOS: ModoDeJogo[] = ['facil', 'normal', 'dificil'];

export const ROTULO_DO_MODO: Record<ModoDeJogo, string> = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil' };

export const MULTIPLICADOR_DO_MODO: Record<ModoDeJogo, string> = { facil: 'x0,5', normal: 'x1', dificil: 'x1,5' };

/** Uma frase curta do que o modo muda, para o seletor e o selo. */
export const RESUMO_DO_MODO: Record<ModoDeJogo, string> = {
    facil: 'Guia, passo a passo e pistas grátis. Pontos x0,5.',
    normal: 'O jogo como foi desenhado. Pontos x1.',
    dificil: 'Sem pistas, poucas tentativas, desafio extra. Pontos x1,5.',
};

export function modoValido(valor: unknown): ModoDeJogo {
    return valor === 'facil' || valor === 'dificil' ? valor : 'normal';
}

/** Um número curto e estável do texto: separa o rascunho de cada código inicial. */
export function selo(texto: string): string {
    let h = 5381;
    for (let i = 0; i < texto.length; i++) h = ((h << 5) + h + texto.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
}
