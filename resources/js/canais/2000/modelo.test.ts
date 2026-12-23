import { describe, expect, it } from 'vitest';

import type { MensagemDeTarefa } from '../tipos';
import { MENSAGENS_EXEMPLO } from './exemplos';
import { apelido, chegadaDa, conversaDa, daConversa, horaCurta, janelaDa, relogio, respondida, selo } from './modelo';

const [DEMANDA, PSIU, SUA, SALA, HELLO, FIM] = MENSAGENS_EXEMPLO;

describe('modelo do canal de 2000', () => {
    it('cada canal cai no seu programa; o que não é de 2000 vira e-mail', () => {
        expect(janelaDa(DEMANDA)).toBe('email');
        expect(janelaDa(PSIU)).toBe('psiu');
        expect(janelaDa(SALA)).toBe('irc');
        expect(janelaDa({ ...DEMANDA, canal: 'chat' })).toBe('psiu');
        expect(janelaDa({ ...DEMANDA, canal: 'memorando' })).toBe('email');
        expect(janelaDa({ ...DEMANDA, canal: 'alerta' })).toBe('email');
    });

    it('a chegada depende do programa, da urgência e do pedido de menos movimento', () => {
        expect(chegadaDa(DEMANDA, false)).toBe('baixando');
        expect(chegadaDa(PSIU, false)).toBe('psiu');
        expect(chegadaDa({ ...PSIU, urgencia: 'alta' }, false)).toBe('chacoalha');
        expect(chegadaDa(SALA, false)).toBe('sala');
        for (const m of MENSAGENS_EXEMPLO) expect(chegadaDa(m, true)).toBe('fade');
    });

    it('agrupa conversas: e-mail um a um, Psiu por contato, a sala inteira junta', () => {
        expect(conversaDa(DEMANDA, MENSAGENS_EXEMPLO)).toBe('email:ex-demanda');
        expect(conversaDa(PSIU, MENSAGENS_EXEMPLO)).toBe('psiu:tico');
        expect(conversaDa(SUA, MENSAGENS_EXEMPLO)).toBe('psiu:tico');
        expect(conversaDa(HELLO, MENSAGENS_EXEMPLO)).toBe('psiu:hello');
        expect(conversaDa(SALA, MENSAGENS_EXEMPLO)).toBe('irc:#agencia');
        expect(daConversa('psiu:tico', MENSAGENS_EXEMPLO).map((m) => m.id)).toEqual(['ex-e1', 'ex-e1-voce']);
    });

    it('reconhece a resposta do jogador pelo texto escolhido', () => {
        expect(respondida(PSIU, MENSAGENS_EXEMPLO)).toBe('ex-e1-r2');
        expect(respondida(DEMANDA, MENSAGENS_EXEMPLO)).toBeNull();
        expect(respondida(FIM, MENSAGENS_EXEMPLO)).toBeNull();
    });

    it('selo, apelido, hora curta e relógio', () => {
        expect(selo(SUA, new Set())).toBe('seu');
        expect(selo(PSIU, new Set([PSIU.id]))).toBe('lido');
        expect(selo(SALA, new Set())).toBe('novo');
        expect(apelido('Rubão')).toBe('rubao');
        expect(apelido('Dr. Fausto Rodovalho')).toBe('fausto');
        expect(apelido('Maria José')).toBe('maria');
        expect(apelido('???')).toBe('visitante');
        expect(horaCurta('seg, 4 de março · 08:40')).toBe('08:40');
        expect(relogio(MENSAGENS_EXEMPLO)).toEqual({ h: 1, min: 5 });
        expect(relogio([DEMANDA] as MensagemDeTarefa[])).toBeNull();
    });
});
