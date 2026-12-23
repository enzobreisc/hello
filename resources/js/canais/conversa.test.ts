import { describe, expect, it } from 'vitest';

import { comRespostasDoJogador, eraDaFase, personalizar, preencherNome } from './conversa';
import { canalDaEra, carregarCanal, FUNDO_DA_MESA } from './registro';
import type { MensagemDeTarefa } from './tipos';

const base: MensagemDeTarefa = {
    id: 'asm-1-demanda',
    tarefa: 'asm-1',
    etapa: null,
    tipo: 'demanda',
    canal: 'memorando',
    de: { id: 'aristides', nome: 'Aristides', papel: 'chefe', cor: '#C9B27C' },
    assunto: 'Para {nome}',
    corpo: 'Ao programador(a) {nome}. Olá, {jogador}.',
    hora: '09:00',
    pedido: '{jogador}, some a lista.',
    respostas: [
        { id: 'asm-1-demanda-r1', texto: 'Protocolado, {nome}.', tom: 'seco' },
        { id: 'asm-1-demanda-r2', texto: 'Bom dia!', tom: 'caloroso' },
    ],
};

describe('conversa', () => {
    it('põe o nome no lugar de {nome} e {jogador}, sem interpretar o nome', () => {
        expect(preencherNome('Oi {nome} e {jogador}', '$& Ana')).toBe('Oi $& Ana e $& Ana');
        const m = personalizar(base, 'Ana');
        expect(m.corpo).toBe('Ao programador(a) Ana. Olá, Ana.');
        expect(m.assunto).toBe('Para Ana');
        expect(m.pedido).toBe('Ana, some a lista.');
        expect(m.respostas?.[0].texto).toBe('Protocolado, Ana.');
        expect(m.id).toBe(base.id);
    });

    it('a resposta escolhida entra logo depois da mensagem, com o id da resposta e respondeA', () => {
        const lista = comRespostasDoJogador([base], { 'asm-1-demanda': 'asm-1-demanda-r2' });
        expect(lista).toHaveLength(2);
        expect(lista[1]).toMatchObject({ id: 'asm-1-demanda-r2', respondeA: 'asm-1-demanda', corpo: 'Bom dia!', de: { id: 'voce' } });
        // Sem escolha, ou com a resposta já na lista, nada é acrescentado.
        expect(comRespostasDoJogador([base], {})).toHaveLength(1);
        expect(comRespostasDoJogador(lista, { 'asm-1-demanda': 'asm-1-demanda-r2' })).toHaveLength(2);
    });

    it('cada fase tem a época dela', () => {
        expect([1, 4, 6].map(eraDaFase)).toEqual([1985, 2005, 2026]);
    });
});

describe('registro de canais', () => {
    it('as seis épocas têm canal próprio', () => {
        for (const era of [1985, 1989, 2000, 2005, 2015, 2026]) expect(canalDaEra(era).proprio).toBe(true);
    });

    it('devolve sempre o mesmo componente para a mesma época (um lazy novo a cada render faria a mesa piscar)', () => {
        for (const era of [1985, 1989, 2000, 2005, 2015, 2026]) {
            const a = canalDaEra(era);
            const b = canalDaEra(era);
            expect(a).toBe(b);
            expect(a.Canal).toBe(b.Canal);
            expect(a.Notificacao).toBe(b.Notificacao);
            expect(a.fundo).toBe(FUNDO_DA_MESA[era as keyof typeof FUNDO_DA_MESA]);
        }
    });

    it('cada época baixa um pacote só uma vez, e ele traz o canal e o aviso', async () => {
        for (const era of [1985, 1989, 2000, 2005, 2015, 2026]) {
            const p = carregarCanal(era);
            expect(carregarCanal(era)).toBe(p);
            const m = await p!;
            expect(m.Canal).toBeTypeOf('function');
            expect(m.Notificacao).toBeTypeOf('function');
        }
        expect(carregarCanal(1999)).toBeNull();
    });

    it('época sem canal usa o geral, sem quebrar', () => {
        const geral = canalDaEra(1999);
        expect(geral.proprio).toBe(false);
        expect(geral.Canal).toBeTypeOf('function');
        expect(geral.Notificacao).toBeTypeOf('function');
    });
});
