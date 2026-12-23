import { describe, expect, it } from 'vitest';

import type { MensagemDeTarefa } from '../tipos';
import {
    apelido,
    chamaAtencao,
    citacaoDe,
    contatosDoPapo,
    conversasDoPapo,
    copiaDe,
    horaDoRelogio,
    programaDe,
    statusDe,
} from './conversa';
import { CONVERSA_SQL1, CONVERSA_SQL4, GUSTAVO, MARLENE, ROSA } from './fixtures';

const msg = (parcial: Partial<MensagemDeTarefa>): MensagemDeTarefa => ({
    id: 'x',
    tarefa: 'sql-1',
    etapa: null,
    tipo: 'conversa',
    canal: 'email',
    de: MARLENE,
    corpo: '',
    hora: '09:00',
    ...parcial,
});

describe('regras da conversa de 2005', () => {
    it('manda cada canal para o programa certo', () => {
        expect(programaDe(msg({ canal: 'email' }))).toBe('correio');
        expect(programaDe(msg({ canal: 'memorando' }))).toBe('correio');
        expect(programaDe(msg({ canal: 'mensageiro' }))).toBe('papo');
        expect(programaDe(msg({ canal: 'alerta' }))).toBe('papo');
        expect(programaDe(msg({ canal: 'celular' }))).toBe('celular');
        expect(programaDe(msg({ canal: 'telefone' }))).toBe('celular');
    });

    it('só a urgência no mensageiro chama atenção', () => {
        expect(chamaAtencao(msg({ canal: 'mensageiro', tipo: 'urgencia' }))).toBe(true);
        expect(chamaAtencao(msg({ canal: 'alerta' }))).toBe(true);
        expect(chamaAtencao(msg({ canal: 'email', tipo: 'urgencia' }))).toBe(false);
        expect(chamaAtencao(msg({ canal: 'mensageiro', tipo: 'urgencia', de: { id: 'voce', nome: 'Ana' } }))).toBe(false);
    });

    it('tira o tratamento do apelido', () => {
        expect(apelido('Dona Marlene')).toBe('Marlene');
        expect(apelido('Seu Arlindo')).toBe('Arlindo');
        expect(apelido('Rosa Teixeira')).toBe('Rosa');
        expect(apelido('Gustavo')).toBe('Gustavo');
    });

    it('põe em cópia quem já estava na conversa, sem o remetente', () => {
        const email = CONVERSA_SQL1.find((m) => m.id === 'sql1-m4')!;
        expect(copiaDe(email, CONVERSA_SQL1).map((r) => r.id)).toEqual([GUSTAVO.id]);
        const daRosa = CONVERSA_SQL1.find((m) => m.id === 'sql1-m7')!;
        expect(copiaDe(daRosa, CONVERSA_SQL1).map((r) => r.id)).toEqual([MARLENE.id, GUSTAVO.id]);
    });

    it('cita o e-mail anterior do mesmo assunto, ignorando o RE:', () => {
        const re = CONVERSA_SQL1.find((m) => m.id === 'sql1-m4')!;
        expect(citacaoDe(re, CONVERSA_SQL1)?.id).toBe('sql1-m1');
        // Assunto novo não cita nada; corpo que já traz "> " também não.
        expect(citacaoDe(CONVERSA_SQL1.find((m) => m.id === 'sql1-m7')!, CONVERSA_SQL1)).toBeNull();
        expect(citacaoDe(CONVERSA_SQL1.find((m) => m.id === 'sql1-m8')!, CONVERSA_SQL1)).toBeNull();
    });

    it('põe a fala do jogador na conversa de quem escreveu antes', () => {
        const lista = [
            msg({ id: 'a', canal: 'mensageiro', de: MARLENE }),
            msg({ id: 'b', canal: 'mensageiro', de: GUSTAVO }),
            msg({ id: 'c', canal: 'mensageiro', de: { id: 'voce', nome: 'Ana' } }),
        ];
        const conversas = conversasDoPapo(lista);
        expect(conversas.get('gustavo')?.map((m) => m.id)).toEqual(['b', 'c']);
        expect(conversas.get('marlene')?.map((m) => m.id)).toEqual(['a']);
        expect(contatosDoPapo(lista).map((c) => c.id)).toEqual(['marlene', 'gustavo']);
    });

    it('deduz o status de cada contato', () => {
        const lista = CONVERSA_SQL4.slice(0, 3);
        expect(statusDe(MARLENE, lista)).toBe('ocupado'); // chamou atenção por último
        expect(statusDe(GUSTAVO, lista)).toBe('disponivel');
        expect(statusDe(ROSA, lista)).toBe('offline');
        expect(statusDe(MARLENE, CONVERSA_SQL4.slice(0, 1))).toBe('offline');
    });

    it('usa a última hora HH:MM no relógio', () => {
        expect(horaDoRelogio(CONVERSA_SQL1)).toBe('16:40');
        expect(horaDoRelogio([msg({ hora: 'ter, 3 de maio' })])).toBeNull();
    });
});
