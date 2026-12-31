import { describe, expect, it } from 'vitest';

import type { MensagemDeTarefa } from '../../canais/tipos';
import type { RespostaDaTentativa } from '../../tipos';
import type { EscritorioDoServidor, ObjetoDoEscritorio } from '../tipos';
import { construirGrafo } from './grafo';
import { falaDoNpc, falasDoSegredo, mensagemParaAbrir, mensagensDoObjeto, naoLidasDoObjeto, nomeDeQuemEntrega, objetoDoCanalDoNpc, objetosVisiveis, ordenarPorProximidade, portaLiberada, resultadoDaTentativa, saidaDaTentativa, textoDoCalendario } from './estado';
import type { ContextoDoEscritorio } from './estado';
import conteudoJson from '../../../../docs/escritorios/1985.json';
import conteudo2005Json from '../../../../docs/escritorios/2005.json';
import asm1 from '../../../../docs/mensagens/asm-1.json';

const conteudo = { ...conteudoJson, passeio_tarefas: ['asm-1'] } as unknown as EscritorioDoServidor;
const objeto = (id: string) => conteudo.objetos.find((o) => o.id === id) as ObjetoDoEscritorio;
const todas = asm1 as unknown as MensagemDeTarefa[];
const doRemetente = todas.filter((m) => m.de.id !== 'voce');

function ctx(extra: Partial<ContextoDoEscritorio> = {}): ContextoDoEscritorio {
    return { conteudo, tarefaId: 'asm-1', mensagens: doRemetente, lidas: new Set(), feitas: 0, total: 5, fechamentoLido: false, ...extra };
}

describe('objetos e mensagens', () => {
    it('cada objeto de canal só pega o canal e o remetente dele', () => {
        const telefone = mensagensDoObjeto(objeto('obj-telefone'), todas);
        expect(telefone.length).toBeGreaterThan(0);
        expect(telefone.every((m) => m.canal === 'telefone' && m.de.id === 'zilda')).toBe(true);
        const mural = mensagensDoObjeto(objeto('obj-mural'), todas);
        expect(mural.every((m) => m.canal === 'bilhete' && ['dalva', 'naldo'].includes(m.de.id))).toBe(true);
        // As respostas do jogador (de.id "voce") nunca contam.
        const minha = { ...todas[0], id: 'resposta-do-jogador', canal: 'telefone', de: { id: 'voce', nome: 'Dev' } } as MensagemDeTarefa;
        expect(mensagensDoObjeto(objeto('obj-telefone'), [...todas, minha]).some((m) => m.id === minha.id)).toBe(false);
        // Objeto que não é de canal não tem mensagens.
        expect(mensagensDoObjeto(objeto('obj-xt'), todas)).toEqual([]);
    });

    it('a conversa que o objeto abre é a primeira não lida, ou a última se tudo foi lido', () => {
        const o = objeto('obj-bandeja');
        const deles = mensagensDoObjeto(o, doRemetente);
        expect(mensagemParaAbrir(o, doRemetente, new Set())?.id).toBe(deles[0].id);
        expect(mensagemParaAbrir(o, doRemetente, new Set([deles[0].id]))?.id).toBe(deles[1].id);
        expect(mensagemParaAbrir(o, doRemetente, new Set(deles.map((m) => m.id)))?.id).toBe(deles[deles.length - 1].id);
        expect(mensagemParaAbrir(o, [], new Set())).toBeNull();
        expect(naoLidasDoObjeto(o, doRemetente, new Set([deles[0].id]))).toBe(deles.length - 1);
    });

    it('o NPC que escreve num canal abre a conversa pelo objeto do canal', () => {
        const naldo = conteudo.npcs.find((n) => n.id === 'naldo')!;
        expect(objetoDoCanalDoNpc(conteudo, naldo)?.id).toBe('obj-mural');
        expect(objetoDoCanalDoNpc(conteudo, { ...naldo, remetente: null })).toBeNull();
    });

    it('o NPC ligado a um objeto no JSON (`abre`) abre esse, e não o primeiro canal dele', () => {
        const c = structuredClone(conteudo);
        // O Naldo escreve só no mural; o telefone ganha o remetente dele para haver dois canais.
        c.objetos.find((o) => o.id === 'obj-telefone')!.de!.push('naldo');
        const naldo = c.npcs.find((n) => n.id === 'naldo')!;
        expect(objetoDoCanalDoNpc(c, naldo)?.id).toBe('obj-telefone');
        expect(objetoDoCanalDoNpc(c, { ...naldo, abre: 'obj-mural' })?.id).toBe('obj-mural');
        // `abre` que não existe, que não é canal ou onde o remetente não escreve: volta ao primeiro canal.
        expect(objetoDoCanalDoNpc(c, { ...naldo, abre: 'obj-fantasma' })?.id).toBe('obj-telefone');
        expect(objetoDoCanalDoNpc(c, { ...naldo, abre: 'obj-xt' })?.id).toBe('obj-telefone');
        expect(objetoDoCanalDoNpc(c, { ...naldo, abre: 'obj-bandeja' })?.id).toBe('obj-telefone');
    });
});

describe('texto de cada época, vindo do JSON', () => {
    it('o calendário usa o texto da época; o de 1985 é exatamente o de sempre', () => {
        expect(textoDoCalendario(conteudo, 2, 5)).toBe('2 de 5 tarefas feitas. Faltam 3.');
        expect(textoDoCalendario(conteudo, 5, 5)).toBe('5 de 5 folhas viradas. A fase está fechada.');
        const outro = { ...conteudo, calendario: { andamento: '{faltam} para o fim ({feitas}/{total}).', fechada: 'Fechou: {feitas}.' } };
        expect(textoDoCalendario(outro, 1, 5)).toBe('4 para o fim (1/5).');
        expect(textoDoCalendario(outro, 5, 5)).toBe('Fechou: 5.');
    });

    it('sem o bloco `calendario` o texto é neutro (nunca "folhas viradas")', () => {
        const { calendario: _fora, ...sem } = conteudo;
        void _fora;
        expect(textoDoCalendario(sem as EscritorioDoServidor, 5, 5)).toBe('5 de 5 tarefas feitas. A fase está fechada.');
        expect(textoDoCalendario(sem as EscritorioDoServidor, 0, 5)).toBe('0 de 5 tarefas feitas. Faltam 5.');
    });

    it('o segredo usa as falas do objeto e, sem elas, as do bloco da época', () => {
        const balde = conteudo.objetos.find((o) => o.id === 'obj-balde')!;
        expect(falasDoSegredo(conteudo, balde)).toBe(conteudo.segredo.falas);
        expect(falasDoSegredo(conteudo, { ...balde, falas: ['a', 'b'] })).toEqual(['a', 'b']);
        expect(falasDoSegredo(conteudo, { ...balde, falas: [] })).toBe(conteudo.segredo.falas);
    });

    it('quem entrega a lembrança é o NPC que o JSON indica', () => {
        expect(nomeDeQuemEntrega(conteudo)).toBe('Dalva');
        expect(nomeDeQuemEntrega({ ...conteudo, lembranca: { ...conteudo.lembranca, quem: 'naldo' } })).toBe('Naldo');
        expect(nomeDeQuemEntrega({ ...conteudo, lembranca: { ...conteudo.lembranca, quem: 'fantasma' } })).toBeNull();
    });
});

describe('o que existe agora', () => {
    it('a folha só depois da porta aberta; o Hello só nas tarefas do Passeio', () => {
        const ids = (c: ContextoDoEscritorio) => objetosVisiveis(c).map((o) => o.id);
        expect(ids(ctx())).not.toContain('obj-folha');
        expect(ids(ctx())).toContain('obj-passeio');
        expect(ids(ctx({ tarefaId: 'asm-2' }))).not.toContain('obj-passeio');
        const aberta = ctx({ feitas: 5, fechamentoLido: true });
        expect(ids(aberta)).toContain('obj-folha');
        expect(ids(aberta)).toHaveLength(14);
        expect(ids(ctx())).toHaveLength(13);
    });

    it('o NPC que sai ao fechar some da cena e da lista com a porta aberta, e só então', () => {
        const c = structuredClone(conteudo);
        c.npcs.find((n) => n.id === 'dalva')!.sai_ao_fechar = true;
        const ids = (x: ContextoDoEscritorio) => objetosVisiveis(x).map((o) => o.id);
        expect(ids(ctx({ conteudo: c }))).toContain('obj-dalva');
        expect(ids(ctx({ conteudo: c, feitas: 5, fechamentoLido: false }))).toContain('obj-dalva');
        const aberta = ids(ctx({ conteudo: c, feitas: 5, fechamentoLido: true }));
        expect(aberta).not.toContain('obj-dalva');
        expect(aberta).toContain('obj-naldo');
        // Sem a marca no JSON, ninguém sai (1985 não muda).
        expect(ids(ctx({ feitas: 5, fechamentoLido: true }))).toContain('obj-dalva');
    });

    it('some_quando e so_quando escondem o objeto conforme a porta, e só ela (não as tarefas feitas)', () => {
        const c = structuredClone(conteudo);
        c.objetos.find((o) => o.id === 'obj-balde')!.some_quando = 'porta_aberta';
        c.objetos.find((o) => o.id === 'obj-estante')!.so_quando = 'porta_aberta';
        const ids = (x: ContextoDoEscritorio) => objetosVisiveis(x).map((o) => o.id);
        const trancada = ids(ctx({ conteudo: c }));
        expect(trancada).toContain('obj-balde');
        expect(trancada).not.toContain('obj-estante');
        // 5/5 sem o fechamento lido: a porta ainda está trancada, e a arte ainda é a de antes.
        const quaseLa = ids(ctx({ conteudo: c, feitas: 5, fechamentoLido: false }));
        expect(quaseLa).toContain('obj-balde');
        expect(quaseLa).not.toContain('obj-estante');
        const aberta = ids(ctx({ conteudo: c, feitas: 5, fechamentoLido: true }));
        expect(aberta).not.toContain('obj-balde');
        expect(aberta).toContain('obj-estante');
        // `porta_trancada` é o inverso.
        c.objetos.find((o) => o.id === 'obj-balde')!.some_quando = 'porta_trancada';
        expect(ids(ctx({ conteudo: c }))).not.toContain('obj-balde');
        expect(ids(ctx({ conteudo: c, feitas: 5, fechamentoLido: true }))).toContain('obj-balde');
    });

    it('2005: as caixas de panelas (tecla 9) somem junto com a arte, quando a porta abre', () => {
        const c2005 = { ...conteudo2005Json, passeio_tarefas: [] } as unknown as EscritorioDoServidor;
        const c = (extra: Partial<ContextoDoEscritorio>) => ({ ...ctx({ conteudo: c2005, tarefaId: 'sql-5', ...extra }) });
        const panelas = (x: ContextoDoEscritorio) => objetosVisiveis(x).find((o) => o.atalho === 9);
        expect(panelas(c({ feitas: 5, fechamentoLido: false }))?.id).toBe('obj-panelas');
        expect(panelas(c({ feitas: 5, fechamentoLido: true }))).toBeUndefined();
    });

    it('a porta abre com as cinco tarefas feitas E o fechamento lido', () => {
        expect(portaLiberada(ctx({ feitas: 4, fechamentoLido: true }))).toBe(false);
        expect(portaLiberada(ctx({ feitas: 5, fechamentoLido: false }))).toBe(false);
        expect(portaLiberada(ctx({ feitas: 5, fechamentoLido: true }))).toBe(true);
        expect(portaLiberada(ctx({ feitas: 0, total: 0, fechamentoLido: true }))).toBe(false);
    });

    it('a lista "Aqui perto" ordena pela distância até onde o dev para, e empata pelo número', () => {
        const g = construirGrafo(conteudo.waypoints, conteudo.ligacoes);
        const ordem = ordenarPorProximidade(objetosVisiveis(ctx()), g, 'w-xt').map((o) => o.id);
        expect(ordem.slice(0, 2)).toEqual(['obj-xt', 'obj-passeio']);
        expect(ordem[2]).toBe('obj-telefone');
        // Estante, balde, calendário e a Dalva param no mesmo ponto: empatam, e vale o número.
        expect(ordem.slice(-4)).toEqual(['obj-estante', 'obj-balde', 'obj-calendario', 'obj-dalva']);
        // De outro ponto a ordem muda; o conjunto não.
        const daPorta = ordenarPorProximidade(objetosVisiveis(ctx()), g, 'w-porta').map((o) => o.id);
        expect(daPorta[0]).toBe('obj-porta');
        expect([...daPorta].sort()).toEqual([...ordem].sort());
    });
});

describe('o resultado da última tentativa', () => {
    const base = { tarefa: 'asm-1', situacao: 'aprovada', concluida: true, etapas_total: 1, etapas_concluidas: 1, proxima_etapa: null, fase_concluida: false, duracao_ms: 4, resultados: [] } satisfies Omit<RespostaDaTentativa, 'exemplo'>;
    const traco = (saida: string, ax: number | null) => ({
        versao: 1,
        status: 'concluido',
        encerramento: null,
        mensagem: null,
        erro: null,
        limites: { instrucoes: 10000, memoria: 65536 },
        instrucoes: [],
        simbolos: { dados: {}, rotulos: {} },
        inicial: null,
        passos: [],
        final: { registradores: ax === null ? {} : { AX: ax }, flags: {}, saida, instrucoes: 3, profundidade_da_pilha: 0 },
    });

    it('a impressora imprime só o que a resposta da tentativa trouxe', () => {
        const r = { ...base, exemplo: traco('Total: 120', 37) } as unknown as RespostaDaTentativa;
        expect(saidaDaTentativa(r, 'asm-1', 2)).toEqual({ tentativa: 2, linhas: ['Total: 120', 'AX=0025'] });
        expect(saidaDaTentativa({ ...r, exemplo: traco('', 37) } as unknown as RespostaDaTentativa, 'asm-1', null)?.linhas).toEqual(['AX=0025']);
        expect(saidaDaTentativa({ ...r, exemplo: traco('', null) } as unknown as RespostaDaTentativa, 'asm-1', null)?.linhas).toEqual(['(nada impresso)']);
    });

    it('sem resposta, ou com a resposta de outra tarefa, não imprime nada', () => {
        const r = { ...base, exemplo: traco('Total: 120', 37) } as unknown as RespostaDaTentativa;
        expect(saidaDaTentativa(null, 'asm-1', null)).toBeNull();
        expect(saidaDaTentativa(r, 'asm-2', null)).toBeNull();
    });

    it('resposta sem traço (um erro do servidor) não inventa saída', () => {
        const r = { ...base, concluida: false, situacao: 'reprovada', exemplo: null } as RespostaDaTentativa;
        expect(saidaDaTentativa(r, 'asm-1', 1)?.linhas.join(' ')).toContain('Sem saída');
    });

    it('o NPC reage ao resultado: passou, falhou ou nenhum', () => {
        const naldo = conteudo.npcs.find((n) => n.id === 'naldo')!;
        expect(resultadoDaTentativa(null)).toBe('nenhuma');
        expect(resultadoDaTentativa({ ...base, exemplo: null })).toBe('passou');
        expect(resultadoDaTentativa({ ...base, concluida: false, exemplo: null })).toBe('falhou');
        expect(falaDoNpc(naldo, 'passou', false)).toBe(naldo.reacoes.passou);
        expect(falaDoNpc(naldo, 'falhou', false)).toBe(naldo.reacoes.falhou);
        expect(falaDoNpc(naldo, 'nenhuma', true)).toBe(naldo.bordao);
    });
});
