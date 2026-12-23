import { describe, expect, it } from 'vitest';

import type { MensagemDeTarefa } from '../tipos';
import { CONVERSAS_2015, conversa } from './exemplos';
import { chegadaDa, colunaDoCartao, inicial, listaDoCartao, pedidoDaVez, respondida, superficieDa } from './modelo';

const JS1 = conversa('js-1');
const [DEMANDA, E1, E2, E3, FIM] = JS1;

describe('modelo do canal de 2015', () => {
    it('as cinco conversas de docs/mensagens estão carregadas, com cinco mensagens cada', () => {
        expect(Object.keys(CONVERSAS_2015)).toEqual(['js-1', 'js-2', 'js-3', 'js-4', 'js-5']);
        for (const lista of Object.values(CONVERSAS_2015)) expect(lista).toHaveLength(5);
    });

    it('cada canal de 2015 vai para a sua superfície, e os de outras épocas caem no meio equivalente', () => {
        const com = (canal: string) => superficieDa({ ...DEMANDA, canal });
        expect(['chat', 'email', 'quadro', 'celular'].map(com)).toEqual(['chat', 'email', 'quadro', 'celular']);
        expect(['memorando', 'telefone', 'alerta', 'mensageiro', 'bbs'].map(com)).toEqual(['email', 'celular', 'quadro', 'chat', 'chat']);
    });

    it('as mensagens escritas para 2015 usam só os quatro canais da época', () => {
        const canais = new Set(Object.values(CONVERSAS_2015).flatMap((l) => l.map((m) => m.canal)));
        expect([...canais].sort()).toEqual(['celular', 'chat', 'email', 'quadro']);
    });

    it('com menos movimento, toda chegada é fade', () => {
        expect(chegadaDa('chat', false)).toBe('sobe');
        expect(chegadaDa('email', false)).toBe('entra');
        expect(chegadaDa('quadro', false)).toBe('cai');
        expect(chegadaDa('celular', false)).toBe('vibra');
        for (const s of ['chat', 'email', 'quadro', 'celular'] as const) expect(chegadaDa(s, true)).toBe('fade');
    });

    it('o cartão anda de coluna conforme as etapas chegam e cai em Feito no fechamento', () => {
        expect(colunaDoCartao([DEMANDA])).toBe('afazer');
        expect(colunaDoCartao([DEMANDA, E1])).toBe('fazendo');
        const replica: MensagemDeTarefa = { ...DEMANDA, id: 'js-1-demanda-r1-rep', tipo: 'conversa', pedido: undefined, respostas: undefined, respondeA: 'js-1-demanda-r1' };
        expect(colunaDoCartao([DEMANDA, replica, E1])).toBe('fazendo');
        expect(listaDoCartao([DEMANDA, E1, E2]).map((i) => i.feito)).toEqual([true, false]);
        expect(colunaDoCartao([DEMANDA, E1, E2, E3])).toBe('revisao');
        expect(listaDoCartao(JS1).map((i) => i.feito)).toEqual([true, true, true]);
        expect(colunaDoCartao(JS1)).toBe('feito');
        expect(listaDoCartao(JS1).map((i) => i.pedido)).toEqual([E1.pedido, E2.pedido, E3.pedido]);
    });

    it('o pedido da vez é o da mensagem aberta, ou o último que chegou', () => {
        expect(pedidoDaVez([DEMANDA, E1], DEMANDA)).toBe(DEMANDA.pedido);
        expect(pedidoDaVez([DEMANDA, E1], null)).toBe(E1.pedido);
        expect(pedidoDaVez(JS1, FIM)).toBe(E3.pedido);
        expect(pedidoDaVez([], null)).toBeNull();
    });

    it('reconhece a resposta do jogador por respondeA e, sem ele, pelo texto', () => {
        const r = E1.respostas![1];
        const peloServidor: MensagemDeTarefa = { ...E1, id: r.id, de: { id: 'voce', nome: 'Ana' }, corpo: r.texto, respondeA: E1.id, respostas: undefined };
        expect(respondida(E1, [DEMANDA, E1, peloServidor])).toBe(r.id);
        const semId: MensagemDeTarefa = { ...peloServidor, id: 'x', respondeA: undefined };
        expect(respondida(E1, [DEMANDA, E1, semId])).toBe(r.id);
        expect(respondida(E1, [DEMANDA, E1])).toBeNull();
        expect(respondida(FIM, [FIM, { ...peloServidor, respondeA: FIM.id }])).toBeNull();
    });

    it('o avatar usa a inicial do nome, sem o pronome de tratamento', () => {
        expect(inicial('Seu Armando')).toBe('A');
        expect(inicial('Bia')).toBe('B');
    });
});
