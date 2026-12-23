import { describe, expect, it } from 'vitest';

import type { MensagemDeTarefa } from '../tipos';
import { LOCAIS as CONVERSAS } from './dev/fixtures';
import { audioDe, ehAgente, horaDaMesa, iniciais, nomeDoCanal, raizDoFio, separarRespostas, superficieDe } from './superficie';

const base: MensagemDeTarefa = { id: 'x', tarefa: 'md-1', etapa: null, tipo: 'conversa', canal: 'chat', de: { id: 'caio', nome: 'Caio', papel: 'dev júnior', cor: '#9BD07A' }, corpo: 'oi', hora: '17:41' };

describe('superfície de cada canal', () => {
    it.each([
        ['chat', 'chat'],
        ['celular', 'celular'],
        ['telefone', 'celular'],
        ['mensageiro', 'celular'],
        ['alerta', 'incidente'],
        ['email', 'email'],
        ['memorando', 'email'],
        ['pombo-correio', 'chat'],
    ])('%s vai para %s', (canal, esperado) => {
        expect(superficieDe({ canal })).toBe(esperado);
    });

    it('as fixtures usam as quatro superfícies', () => {
        const todas = Object.values(CONVERSAS).flat();
        expect(new Set(todas.map(superficieDe))).toEqual(new Set(['chat', 'celular', 'incidente', 'email']));
        expect(new Set(todas.flatMap((m) => m.anexos ?? []).map((a) => a.tipo))).toEqual(new Set(['codigo', 'log', 'tabela', 'imagem', 'arquivo']));
    });
});

describe('convenções da época', () => {
    it('separa reações (tom "reacao") de respostas rápidas', () => {
        const m = { ...base, respostas: [{ id: 'a', texto: 'olhos', tom: 'reacao' }, { id: 'b', texto: 'Vou ver.', tom: 'calmo' }] };
        const { reacoes, rapidas } = separarRespostas(m);
        expect(reacoes.map((r) => r.id)).toEqual(['a']);
        expect(rapidas.map((r) => r.id)).toEqual(['b']);
    });

    it('áudio é um anexo de arquivo com extensão de áudio', () => {
        expect(audioDe({ ...base, anexos: [{ tipo: 'arquivo', titulo: 'audio-0m14.ogg', tamanho: '0:14' }] })?.tamanho).toBe('0:14');
        expect(audioDe({ ...base, anexos: [{ tipo: 'arquivo', titulo: '.env', tamanho: '1 KB' }] })).toBeNull();
    });

    it('reconhece colegas que são agentes', () => {
        expect(ehAgente({ ...base, de: { id: 'hello', nome: 'Hello', papel: 'agente do time', cor: '#B79CFF' } })).toBe(true);
        expect(ehAgente({ ...base, de: { id: 'agente-4', nome: 'Agente 4', papel: 'revisor', cor: '#6AA8FF' } })).toBe(true);
        expect(ehAgente(base)).toBe(false);
        expect(ehAgente({ ...base, de: { id: 'voce', nome: 'Ana' } })).toBe(false);
    });

    it('a raiz do fio é a primeira demanda sem etapa', () => {
        const ms = CONVERSAS['md-1'];
        expect(raizDoFio(ms)?.id).toBe('md-1-m1');
        expect(raizDoFio([base])).toBeNull();
    });

    it('relógio da mesa usa a última hora HH:MM', () => {
        expect(horaDaMesa([{ ...base, hora: '17:44' }, { ...base, hora: 'ter, 3 de maio' }])).toBe('17:44');
        expect(horaDaMesa([])).toBe('17:40');
    });

    it('nome do canal e iniciais', () => {
        expect(nomeDoCanal([base])).toBe('incidentes');
        expect(nomeDoCanal([{ ...base, tarefa: 'abertura' }])).toBe('boas-vindas');
        expect(iniciais('Otávio Lacerda')).toBe('OL');
        expect(iniciais('Tânia')).toBe('T');
        expect(iniciais('Profa. Dalva Quintanilha')).toBe('DQ');
    });
});
