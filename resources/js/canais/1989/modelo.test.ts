import { describe, expect, it } from 'vitest';

import type { MensagemDeTarefa } from '../tipos';
import { cabecalhoDoFax, chegadaDo, comNome, diaDa, horaDaPilha, papelDa, respondida, selo } from './modelo';

const base: MensagemDeTarefa = {
    id: 'c-9-demanda',
    tarefa: 'c-9',
    etapa: null,
    tipo: 'demanda',
    canal: 'memorando',
    de: { id: 'orestes', nome: 'Seu Orestes', papel: 'chefe do CPD do banco', cor: '#D6A15E' },
    corpo: 'Ao(À) programador(a) {nome}.',
    hora: 'qua, 20 de dezembro',
    respostas: [
        { id: 'c-9-demanda-r1', texto: 'Recebido.', tom: 'seco' },
        { id: 'c-9-demanda-r2', texto: 'Pode deixar!', tom: 'caloroso' },
    ],
};
const m = (x: Partial<MensagemDeTarefa>): MensagemDeTarefa => ({ ...base, ...x });
const voce = { id: 'voce' as const, nome: 'Ana' };

describe('modelo do canal de 1989', () => {
    it('escolhe o objeto pelo canal; canais eletrônicos de outras épocas viram BBS', () => {
        expect(papelDa(m({ canal: 'fax' }))).toBe('fax');
        expect(papelDa(m({ canal: 'bbs' }))).toBe('bbs');
        expect(papelDa(m({ canal: 'email' }))).toBe('bbs');
        expect(papelDa(m({ canal: 'telefone' }))).toBe('telefone');
        expect(papelDa(m({ canal: 'listagem' }))).toBe('listagem');
        expect(papelDa(m({ canal: 'carta' }))).toBe('memorando');
        expect(papelDa(m({ canal: 'bbs', de: voce }))).toBe('bbs');
        expect(papelDa(m({ canal: 'bilhete', de: voce }))).toBe('bilhete');
    });

    it('com menos movimento, toda chegada vira fade', () => {
        expect(chegadaDo('fax', false)).toBe('fax');
        expect(chegadaDo('bbs', false)).toBe('modem');
        expect(chegadaDo('bbs', true)).toBe('fade');
    });

    it('troca {nome} e nunca deixa vazio', () => {
        expect(comNome(base.corpo, 'Rafa')).toBe('Ao(À) programador(a) Rafa.');
        expect(comNome(base.corpo, '  ')).toBe('Ao(À) programador(a) Você.');
    });

    it('acha o dia da mensagem, mesmo quando ela só traz a hora', () => {
        const lista = [base, m({ id: 'b', hora: '14:15', canal: 'fax' })];
        expect(diaDa(lista[1], lista)).toEqual({ dia: 20, mes: 11 });
        expect(cabecalhoDoFax(lista[1], lista)).toBe('20 DEZ 89  14:15');
        expect(cabecalhoDoFax(base, lista)).toBe('20 DEZ 89');
        expect(diaDa(null, [m({ hora: '09:00' })])).toBeNull();
    });

    it('encurta a data para a pilha', () => {
        expect(horaDaPilha('ter, 7 de novembro')).toBe('7/11');
        expect(horaDaPilha('09:12')).toBe('09:12');
    });

    it('sabe se a mensagem foi respondida e marca os selos', () => {
        const resposta = m({ id: 'c-9-demanda-r2', respondeA: base.id, de: voce, corpo: 'Pode deixar!' });
        expect(respondida(base, [base, resposta])).toBe('c-9-demanda-r2');
        expect(respondida(base, [base])).toBeNull();
        // texto igual sem respondeA não conta
        expect(respondida(base, [base, m({ id: 'x', de: voce, corpo: 'Pode deixar!' })])).toBeNull();
        expect(selo(base, new Set())).toBe('novo');
        expect(selo(base, new Set([base.id]))).toBe('lido');
        expect(selo(resposta, new Set())).toBe('seu');
    });
});
