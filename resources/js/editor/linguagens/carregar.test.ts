import { describe, expect, it } from 'vitest';

import { configDaFase } from '../../fase/epocas';
import { carregarLinguagem, ehLinguagemDeChaves } from './carregar';

describe('linguagem do editor por fase', () => {
    it('cada fase usa a linguagem dela', () => {
        const porFase = [1, 2, 3, 4, 5, 6].map((n) => configDaFase(n)?.linguagem);
        expect(porFase).toEqual(['asm', 'c', 'php', 'sql', 'js', 'md']);
    });
    it('só C, PHP e JavaScript baixam o módulo de realce', async () => {
        expect(['asm', 'sql', 'md', 'c', 'php', 'js'].map(ehLinguagemDeChaves)).toEqual([false, false, false, true, true, true]);
        expect(await carregarLinguagem('asm')).toEqual([]);
        expect(await carregarLinguagem('sql')).toEqual([]);
        expect(await carregarLinguagem('c')).not.toEqual([]);
    });
});
