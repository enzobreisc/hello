import type { Extension } from '@codemirror/state';

import type { LinguagemDeChaves } from './escaner';

const DE_CHAVES = new Set<string>(['c', 'php', 'js']);

/** C, PHP e JavaScript têm realce, recuo e pares de parênteses; Assembly, SQL e diff cuidam de si no editor. */
export function ehLinguagemDeChaves(linguagem: string): linguagem is LinguagemDeChaves {
    return DE_CHAVES.has(linguagem);
}

/** Baixa o módulo da linguagem só quando a fase pede (um pacote separado no build). */
export async function carregarLinguagem(linguagem: string): Promise<Extension> {
    if (!ehLinguagemDeChaves(linguagem)) return [];
    const modulo = await import('./extensao');
    return modulo.default(linguagem);
}
