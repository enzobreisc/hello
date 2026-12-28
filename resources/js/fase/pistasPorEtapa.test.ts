import { describe, expect, it } from 'vitest';

import { recortarPistaPorEtapa } from './pistasPorEtapa';

const MEDIA = 'Etapa 1: zere AX e avance SI de 2 em 2. Etapa 2: JCXZ desvia antes do laço. Etapa 3: depois de um ADD, a flag CF avisa.';

describe('recortarPistaPorEtapa', () => {
    it('na etapa 1 só mostra o trecho da etapa 1', () => {
        const r = recortarPistaPorEtapa(MEDIA, 1, 3, 2);
        expect(r.trechos).toEqual([{ etapa: 1, texto: 'zere AX e avance SI de 2 em 2.' }]);
        expect(JSON.stringify(r)).not.toContain('JCXZ');
        expect(JSON.stringify(r)).not.toContain('CF');
    });

    it('na etapa 2 mostra as duas primeiras, e na última, todas', () => {
        expect(recortarPistaPorEtapa(MEDIA, 2, 3, 2).trechos.map((t) => t.etapa)).toEqual([1, 2]);
        expect(recortarPistaPorEtapa(MEDIA, 3, 3, 2).trechos.map((t) => t.etapa)).toEqual([1, 2, 3]);
    });

    it('a pista sem divisão por etapa passa inteira, exceto "quase a resposta" antes da última etapa', () => {
        expect(recortarPistaPorEtapa('Veja o que AX já guarda.', 1, 3, 1)).toEqual({ trechos: [{ etapa: null, texto: 'Veja o que AX já guarda.' }], entregaTudo: false });
        expect(recortarPistaPorEtapa('XOR AX, AX; JCXZ FIM', 1, 3, 3).entregaTudo).toBe(true);
        expect(recortarPistaPorEtapa('XOR AX, AX; JCXZ FIM', 3, 3, 3).entregaTudo).toBe(false);
    });
});
