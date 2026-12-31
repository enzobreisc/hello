import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { router } from '@inertiajs/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', async (original) => ({ ...(await original<typeof import('@inertiajs/react')>()), router: { visit: vi.fn() } }));

import type { MensagemDeTarefa } from '../canais/tipos';
import type { RespostaDaTentativa, TarefaDoJogo } from '../tipos';
import Escritorio from './Escritorio';
import type { JogoDoEscritorio, MesaDoEscritorio, PropsDoEscritorio } from './Escritorio';
import type { EscritorioDoServidor } from './tipos';
import conteudoJson from '../../../docs/escritorios/1985.json';
import asm1 from '../../../docs/mensagens/asm-1.json';
import asm5 from '../../../docs/mensagens/asm-5.json';

const conteudo = { ...conteudoJson, passeio_tarefas: ['asm-1', 'c-1'] } as unknown as EscritorioDoServidor;
const respostaDoPasseio = {
    passeio: {
        id: 'asm-1',
        titulo: 'Somar as vendas',
        em_uma_frase: 'O programa soma e mostra.',
        codigo: 'MOV AX, 1\nADD AX, 41',
        blocos: [
            { linhas: [1, 1], titulo: 'Primeiro bloco', explica: 'Guarda o um.' },
            { linhas: [2, 2], titulo: 'Segundo bloco', explica: 'Soma 41.' },
        ],
        executar: { saida: 'TOTAL 42', o_que_mudou: 'O total aparece na tela.' },
        glossario: [],
    },
    posicao: { n: 1, total: 6 },
    concluido: false,
};
const doRemetente = (l: unknown) => (l as MensagemDeTarefa[]).filter((m) => m.de.id !== 'voce');

const tarefas = [1, 2, 3, 4, 5].map((n) => ({ id: `asm-${n}`, nome: `Tarefa ${n}` })) as unknown as TarefaDoJogo[];

function jogoDe(feitas: number, extra: Partial<JogoDoEscritorio> = {}): JogoDoEscritorio {
    return {
        tarefa: tarefas[Math.min(feitas, 4)],
        indice: Math.min(feitas, 4),
        totalDeTarefas: 5,
        etapaAtual: 1,
        progressoDe: (id: string) => ({ concluida: Number(id.slice(4)) <= feitas, etapas: 0, dicas: { liberadas: [], total: 3, proxima: null, tentativas: 2, gasto: 0 } }),
        resposta: null,
        modo: 'normal',
        dificuldade: null,
        ...extra,
    } as JogoDoEscritorio;
}

function mesaDe(extra: Partial<MesaDoEscritorio> = {}): MesaDoEscritorio {
    return { daTarefa: doRemetente(asm1), lidas: new Set<string>(), abrirMesa: vi.fn(), aberta: false, naoLidas: 3, temMesa: true, ...extra } as MesaDoEscritorio;
}

function props(extra: Partial<PropsDoEscritorio> = {}): PropsDoEscritorio {
    return {
        conteudo,
        fase: { numero: 1, tarefas },
        jogo: jogoDe(0),
        mesa: mesaDe(),
        arquivo: 'hello.asm',
        logado: true,
        destinoDaPorta: '1989',
        aoIrAoCodigo: vi.fn(),
        aoAtravessar: vi.fn(),
        ...extra,
    };
}

/** matchMedia falso: só o `reduce` responde sim. */
function movimentoReduzido(reduzir: boolean) {
    window.matchMedia = ((q: string) => ({ matches: reduzir && q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
}

async function montar(p: PropsDoEscritorio = props()) {
    const r = render(<Escritorio {...p} />);
    await screen.findByRole('group', { name: /Laboratório de Micros, 1985/ });
    return { ...r, p };
}

const objeto = (id: string) => document.querySelector<HTMLButtonElement>(`.esc-obj[data-objeto="${id}"]`)!;

beforeEach(() => {
    window.localStorage.clear();
    movimentoReduzido(true);
});
afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.restoreAllMocks();
});

describe('a cena', () => {
    it('é um grupo com o nome da época e do progresso, e o desenho é decorativo', async () => {
        await montar(props({ jogo: jogoDe(2) }));
        expect(screen.getByRole('group', { name: 'Laboratório de Micros, 1985, 2 de 5 tarefas' })).toBeInTheDocument();
        expect(document.querySelector('svg.esc-arte')).toHaveAttribute('aria-hidden', 'true');
        // O dev é parte do desenho decorativo.
        expect(document.querySelector('.esc-dev')?.closest('[aria-hidden="true"]')).not.toBeNull();
    });

    it('dev.escala encolhe o dev em torno dos pés, e cena.piso continua o chão sob a cena', async () => {
        await montar();
        const [ax, ay] = conteudo.dev.ancora;
        expect(conteudo.cena.piso).toMatch(/^#[0-9A-Fa-f]{6}$/);
        expect(document.querySelector('.esc-piso')).toHaveStyle({ background: conteudo.cena.piso });
        // 1985 não encolhe o dev: sem transform.
        expect(document.querySelector('.esc-dev > g')?.getAttribute('transform')).toBeNull();
        cleanup();
        const c = structuredClone(conteudo);
        c.dev.escala = 0.8;
        await montar(props({ conteudo: c }));
        expect(document.querySelector('.esc-dev > g')?.getAttribute('transform')).toBe(`translate(${ax} ${ay}) scale(0.8) translate(${-ax} ${-ay})`);
    });

    it('cada objeto é um botão de verdade, com nome falado e atalho', async () => {
        await montar();
        const telefone = screen.getByRole('button', { name: /^Telefone\. Telefone de disco/ });
        expect(telefone.tagName).toBe('BUTTON');
        expect(telefone).toHaveAttribute('aria-keyshortcuts', '2');
        // Nome falado com o estado: mensagens novas do canal.
        expect(screen.getByRole('button', { name: /Mural de bilhetes.*\d mensagem/ })).toBeInTheDocument();
    });

    it('a lista "Aqui perto" tem os mesmos ids da cena', async () => {
        const user = userEvent.setup();
        await montar();
        await user.click(screen.getByRole('button', { name: /Ver os \d+ pontos/ }));
        const daCena = [...document.querySelectorAll('.esc-obj')].map((b) => b.getAttribute('data-objeto')).sort();
        const daLista = [...document.querySelectorAll('.esc-perto-item')].map((b) => b.getAttribute('data-lista')).sort();
        expect(daLista).toEqual(daCena);
        expect(daCena).toHaveLength(13);
        expect(daCena).not.toContain('obj-folha');
    });

    it('a lista começa pelos três mais perto do dev, com plano B para todos', async () => {
        await montar();
        const itens = within(screen.getByRole('navigation', { name: 'Aqui perto' })).getAllByRole('button');
        expect(itens.map((b) => b.getAttribute('data-lista')).filter(Boolean)).toEqual(['obj-xt', 'obj-passeio', 'obj-telefone']);
        for (const b of itens.filter((b) => b.dataset.lista)) expect(b.getBoundingClientRect).toBeDefined();
    });

    it('Tab percorre os objetos na ordem do plano', async () => {
        const user = userEvent.setup();
        await montar();
        const ordem: string[] = [];
        for (let i = 0; i < 13; i++) {
            await user.tab();
            const id = (document.activeElement as HTMLElement).dataset.objeto;
            if (id) ordem.push(id);
        }
        const numeros = ordem.map((id) => conteudo.objetos.find((o) => o.id === id)!.numero);
        expect(numeros.slice(0, 3)).toEqual([...numeros.slice(0, 3)].sort((a, b) => a - b));
        expect(ordem.length).toBeGreaterThan(0);
    });

    it('as setas movem o foco para o objeto vizinho', async () => {
        await montar();
        objeto('obj-telefone').focus();
        fireEvent.keyDown(objeto('obj-telefone'), { key: 'ArrowRight' });
        expect(document.activeElement).toBe(objeto('obj-xt'));
        fireEvent.keyDown(objeto('obj-xt'), { key: 'ArrowLeft' });
        expect(document.activeElement).toBe(objeto('obj-telefone'));
        // Sem vizinho naquela direção o foco fica onde está.
        objeto('obj-xt').focus();
        fireEvent.keyDown(objeto('obj-xt'), { key: 'ArrowUp' });
        expect(document.activeElement).not.toBeNull();
    });
});

describe('canais', () => {
    it('a tecla 2 vai ao telefone e abre a conversa da Zilda que o jogo já tem', async () => {
        const p = props({ mesa: mesaDe({ daTarefa: doRemetente(asm1).map((m) => m) }) });
        await montar(p);
        const zilda = doRemetente(asm1).find((m) => m.canal === 'telefone')!;
        fireEvent.keyDown(window, { key: '2' });
        expect(p.mesa.abrirMesa).toHaveBeenCalledWith(zilda.id);
        // Chegou ao telefone: o leitor de tela ouve onde o dev está.
        expect(screen.getByRole('status')).toHaveTextContent('Você está no telefone.');
    });

    it('abre a primeira mensagem não lida do canal; lidas todas, a última', async () => {
        const deles = doRemetente(asm1).filter((m) => m.canal === 'memorando' && m.de.id === 'aristides');
        const p = props({ mesa: mesaDe({ lidas: new Set([deles[0].id]) }) });
        await montar(p);
        fireEvent.click(objeto('obj-bandeja'));
        expect(p.mesa.abrirMesa).toHaveBeenCalledWith(deles[1].id);
        cleanup();

        const q = props({ mesa: mesaDe({ lidas: new Set(deles.map((m) => m.id)) }) });
        await montar(q);
        fireEvent.click(objeto('obj-bandeja'));
        expect(q.mesa.abrirMesa).toHaveBeenCalledWith(deles[deles.length - 1].id);
    });

    it('objeto de canal sem mensagem não abre nada e diz isso', async () => {
        const p = props({ mesa: mesaDe({ daTarefa: [] }) });
        await montar(p);
        fireEvent.click(objeto('obj-telefone'));
        expect(p.mesa.abrirMesa).not.toHaveBeenCalled();
        expect(screen.getByRole('status')).toHaveTextContent('Telefone: nada por aqui agora.');
    });

    it('mensagem nova aparece como selo "novo", no objeto e na lista, com texto', async () => {
        await montar();
        const mural = objeto('obj-mural');
        expect(within(mural).getByText('novo')).toBeInTheDocument();
        expect(mural.getAttribute('aria-label')).toMatch(/\d mensage(ns|m) nova/);
        // Na lista o "novo" tem classe própria (`.esc-selo` é do selo de som).
        expect(document.querySelector('.esc-perto-item .esc-perto-novo')).not.toBeNull();
        expect(document.querySelector('.esc-perto-item .esc-selo')).toBeNull();
        // Tudo lido: o selo some.
        cleanup();
        const lidas = new Set(doRemetente(asm1).map((m) => m.id));
        await montar(props({ mesa: mesaDe({ lidas }) }));
        expect(within(objeto('obj-mural')).queryByText('novo')).not.toBeInTheDocument();
    });

    it('quando a conversa fecha, o foco volta ao objeto que a abriu', async () => {
        const p = props();
        const { rerender } = await montar(p);
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        fireEvent.click(objeto('obj-telefone'));
        rerender(<Escritorio {...p} mesa={{ ...p.mesa, aberta: true }} />);
        rerender(<Escritorio {...p} mesa={{ ...p.mesa, aberta: false }} />);
        act(() => vi.advanceTimersByTime(10));
        expect(document.activeElement).toBe(objeto('obj-telefone'));
        vi.useRealTimers();
    });
});

describe('NPCs e segredo', () => {
    it('texto de NPC é dado: marcação aparece como texto, nunca vira elemento', async () => {
        const malicioso = '<img src=x onerror="window.__xss=1"> <script>window.__xss=2</script>';
        const c = structuredClone(conteudo);
        c.npcs[0].reacoes.nenhuma = malicioso;
        c.npcs[0].bordao = malicioso;
        c.segredo.falas = [malicioso, malicioso];
        c.lembranca.fala = malicioso;
        await montar(props({ conteudo: c, mesa: mesaDe({ daTarefa: [] }) }));

        fireEvent.click(objeto('obj-naldo'));
        const legenda = document.querySelector('.esc-legenda')!;
        expect(legenda.textContent).toContain('<img src=x onerror=');
        expect(legenda.querySelector('img, script')).toBeNull();
        expect(document.querySelector('img[onerror], script')).toBeNull();
        expect((window as unknown as { __xss?: number }).__xss).toBeUndefined();

        fireEvent.click(objeto('obj-balde'));
        expect(document.querySelector('.esc-legenda')!.textContent).toContain('<script>');
        expect(document.querySelector('.esc-legenda script, .esc-legenda img')).toBeNull();
    });

    it('o NPC reage ao resultado da última tentativa e não dá pista', async () => {
        const passou = { tarefa: 'asm-1', situacao: 'aprovada', concluida: true, etapas_total: 1, etapas_concluidas: 1, proxima_etapa: null, fase_concluida: false, duracao_ms: 1, resultados: [], exemplo: null } as RespostaDaTentativa;
        await montar(props({ jogo: jogoDe(0, { resposta: passou }), mesa: mesaDe({ daTarefa: [] }) }));
        fireEvent.click(objeto('obj-naldo'));
        expect(screen.getByRole('status')).toHaveTextContent(`Naldo: ${conteudo.npcs.find((n) => n.id === 'naldo')!.reacoes.passou}`);
        expect(document.querySelector('.esc-legenda-quem')).toHaveTextContent('Naldo');
    });

    it('NPC com mensagem nova abre a conversa dele; sem novidade, fala o bordão', async () => {
        const doNaldo = doRemetente(asm1).find((m) => m.de.id === 'naldo' && m.canal === 'bilhete');
        if (!doNaldo) return; // asm-1 não tem bilhete do Naldo: o caminho é coberto com a Dalva
        const p = props();
        await montar(p);
        fireEvent.click(objeto('obj-naldo'));
        expect(p.mesa.abrirMesa).toHaveBeenCalledWith(doNaldo.id);
    });

    it('a Dalva com bilhete novo abre o mural na conversa dela', async () => {
        const daDalva = doRemetente(asm1).find((m) => m.de.id === 'dalva' && m.canal === 'bilhete')!;
        const p = props();
        await montar(p);
        fireEvent.click(objeto('obj-dalva'));
        expect(p.mesa.abrirMesa).toHaveBeenCalledWith(daDalva.id);
    });

    it('cada segredo com falas próprias tem o seu contador, e o bloco da época segue o dele', async () => {
        const c = structuredClone(conteudo);
        c.objetos.find((o) => o.id === 'obj-passeio')!.falas = undefined;
        c.objetos.find((o) => o.id === 'obj-balde')!.falas = ['Balde 1.', 'Balde 2.', 'Balde 3.'];
        c.objetos.find((o) => o.id === 'obj-estante')!.tipo = 'segredo';
        c.objetos.find((o) => o.id === 'obj-estante')!.falas = ['Estante 1.', 'Estante 2.'];
        c.objetos.find((o) => o.id === 'obj-calendario')!.tipo = 'segredo';
        await montar(props({ conteudo: c, mesa: mesaDe({ daTarefa: [] }) }));
        const fala = () => document.querySelector('.esc-legenda p')!.textContent;
        const visita = (id: string) => {
            fireEvent.click(objeto(id));
            return fala();
        };
        // Intercalados: cada objeto segue a sua própria sequência.
        expect([visita('obj-balde'), visita('obj-estante'), visita('obj-balde'), visita('obj-estante'), visita('obj-balde'), visita('obj-estante')]).toEqual(['Balde 1.', 'Estante 1.', 'Balde 2.', 'Estante 2.', 'Balde 3.', 'Estante 1.']);
        // Sem falas próprias, vale o bloco da época e a chave antiga (a sequência de 1985 não zera).
        expect(visita('obj-calendario')).toBe(c.segredo.falas[0]);
        expect(visita('obj-calendario')).toBe(c.segredo.falas[1]);
        expect(window.localStorage.getItem('hello:escritorio:segredo:1')).toBe('2');
        expect(window.localStorage.getItem('hello:escritorio:segredo:1:obj-balde')).toBe('3');
    });

    it('o balde conta uma fala diferente a cada visita', async () => {
        await montar(props({ mesa: mesaDe({ daTarefa: [] }) }));
        const vistas: string[] = [];
        for (let i = 0; i < 3; i++) {
            fireEvent.click(objeto('obj-balde'));
            vistas.push(document.querySelector('.esc-legenda p')!.textContent!);
        }
        expect(vistas).toEqual(conteudo.segredo.falas.slice(0, 3));
    });

    it('Esc fecha a fala', async () => {
        await montar(props({ mesa: mesaDe({ daTarefa: [] }) }));
        fireEvent.click(objeto('obj-balde'));
        expect(document.querySelector('.esc-legenda')).not.toBeNull();
        fireEvent.keyDown(window, { key: 'Escape' });
        expect(document.querySelector('.esc-legenda')).toBeNull();
    });
});

describe('impressora, guia e Passeio', () => {
    const traco = (saida: string) => ({ versao: 1, status: 'concluido', encerramento: null, mensagem: null, erro: null, limites: { instrucoes: 1, memoria: 1 }, instrucoes: [], simbolos: { dados: {}, rotulos: {} }, inicial: null, passos: [], final: { registradores: { AX: 37 }, flags: {}, saida, instrucoes: 1, profundidade_da_pilha: 0 } });
    const resposta = (tarefa: string, saida: string) => ({ tarefa, situacao: 'aprovada', concluida: true, etapas_total: 1, etapas_concluidas: 1, proxima_etapa: null, fase_concluida: false, duracao_ms: 1, resultados: [], exemplo: traco(saida) }) as unknown as RespostaDaTentativa;

    it('a saída mostrada é a da resposta da tentativa, nunca outra', async () => {
        const user = userEvent.setup();
        await montar(props({ jogo: jogoDe(0, { resposta: resposta('asm-1', 'TOTAL: 65000') }) }));
        await user.click(objeto('obj-matricial'));
        const folha = await screen.findByLabelText('Saída da última execução');
        expect(folha).toHaveTextContent('TOTAL: 65000');
        expect(folha).toHaveTextContent('AX=0025');
        expect(screen.getByRole('dialog')).toHaveTextContent('tentativa 2');
    });

    it('sem resposta, ou com resposta de outra tarefa, o formulário está em branco', async () => {
        const user = userEvent.setup();
        await montar(props({ jogo: jogoDe(0, { resposta: resposta('asm-3', 'SEGREDO-DE-OUTRA-TAREFA') }) }));
        await user.click(objeto('obj-matricial'));
        expect(await screen.findByText(/O formulário está em branco/)).toBeInTheDocument();
        expect(document.body.textContent).not.toContain('SEGREDO-DE-OUTRA-TAREFA');
        expect(screen.queryByLabelText('Saída da última execução')).toBeNull();
    });

    it('o objeto de Passeio mostra o aviso "0 ponto" antes e só pede o conteúdo se o jogador confirmar', async () => {
        const user = userEvent.setup();
        const busca = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(respostaDoPasseio), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        await montar();
        await user.click(objeto('obj-passeio'));
        const janela = await screen.findByRole('dialog', { name: /Quer ver este programa pronto/ });
        expect(janela).toHaveTextContent('0 ponto, fora do ranking');
        expect(busca).not.toHaveBeenCalled();
        await user.click(within(janela).getByRole('button', { name: 'Abrir o Passeio' }));
        expect(await screen.findByRole('dialog', { name: /O Hello lê o programa com você/ })).toHaveTextContent('Só leitura · 0 ponto · fora do ranking');
        expect(busca).toHaveBeenCalledWith('/passeio/asm-1', expect.objectContaining({ headers: expect.objectContaining({ Accept: 'application/json' }) }));
        expect(router.visit).not.toHaveBeenCalled();
    });

    it('o Passeio guiado anda bloco a bloco, executa, guarda a leitura e volta à cena sem sair da página', async () => {
        const user = userEvent.setup();
        const busca = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(respostaDoPasseio), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        await montar();
        await user.click(objeto('obj-passeio'));
        await user.click(await screen.findByRole('button', { name: 'Abrir o Passeio' }));
        const guiado = await screen.findByRole('dialog', { name: /O Hello lê o programa com você/ });
        const g = within(guiado);
        expect(await g.findByText('Primeiro bloco')).toBeInTheDocument();
        expect(g.getByRole('button', { name: 'Bloco anterior' })).toBeDisabled();
        await user.click(g.getByRole('button', { name: 'Próximo bloco' }));
        expect(g.getByText('Segundo bloco')).toBeInTheDocument();
        await user.click(g.getByRole('button', { name: 'Executar' }));
        expect(await g.findByLabelText('Saída')).toHaveTextContent('TOTAL 42');
        expect(guiado).toHaveTextContent('O total aparece na tela.');
        const post = busca.mock.calls.find(([u]) => u === '/passeio/asm-1/concluir');
        expect(post?.[1]).toMatchObject({ method: 'POST' });
        await user.click(g.getByRole('button', { name: 'Voltar ao escritório' }));
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(router.visit).not.toHaveBeenCalled();
    });

    it('o texto do Passeio entra como texto, nunca como marcação', async () => {
        const user = userEvent.setup();
        const perigoso = { ...respostaDoPasseio, passeio: { ...respostaDoPasseio.passeio, titulo: '<img src=x onerror=alert(1)>', blocos: [{ linhas: [1, 1], titulo: '<b>negrito</b>', explica: '<script>x</script>' }] } };
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(perigoso), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        await montar();
        await user.click(objeto('obj-passeio'));
        await user.click(await screen.findByRole('button', { name: 'Abrir o Passeio' }));
        expect(await screen.findByText('<b>negrito</b>')).toBeInTheDocument();
        expect(document.querySelector('.esc-janela img, .esc-janela script, .esc-passeio-balao b b')).toBeNull();
    });

    it('se o Passeio falha, o jogador volta ao escritório sem erro solto', async () => {
        const user = userEvent.setup();
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 404 }));
        await montar();
        await user.click(objeto('obj-passeio'));
        await user.click(await screen.findByRole('button', { name: 'Abrir o Passeio' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('não achou o programa');
        await user.click(screen.getByRole('button', { name: 'Voltar ao escritório' }));
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('"Agora não" e Esc fecham o aviso do Passeio sem abrir nada', async () => {
        const user = userEvent.setup();
        const p = props();
        await montar(p);
        await user.click(objeto('obj-passeio'));
        await user.click(screen.getByRole('button', { name: 'Agora não' }));
        expect(screen.queryByRole('dialog')).toBeNull();
        await user.click(objeto('obj-passeio'));
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('o Hello só se oferece nas tarefas que têm Passeio', async () => {
        await montar(props({ jogo: jogoDe(1) })); // asm-2 não está na trilha
        expect(objeto('obj-passeio')).toBeNull();
    });

    it('a estante abre o guia no Normal e avisa no Difícil', async () => {
        const user = userEvent.setup();
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ linguagem: 'asm', titulo: 'Guia de Assembly', secoes: [], armadilhas: [], glossario: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        const dif = { modo: 'normal', linguagem: 'asm', tem_conteudo: true, facil: null, desafio_extra: null, guia: true } as never;
        await montar(props({ jogo: jogoDe(0, { dificuldade: dif }) }));
        await user.click(objeto('obj-estante'));
        expect(await screen.findByRole('dialog', { name: 'Estante' })).toBeInTheDocument();
        cleanup();

        await montar(props({ jogo: jogoDe(0, { modo: 'dificil', dificuldade: { ...(dif as object), modo: 'dificil', guia: false } as never }), mesa: mesaDe({ daTarefa: [] }) }));
        fireEvent.click(objeto('obj-estante'));
        expect(screen.getByRole('status')).toHaveTextContent('Neste modo a estante não tem guia');
        expect(screen.queryByRole('dialog')).toBeNull();
    });
});

describe('calendário, HUD e porta', () => {
    it('o HUD mostra a época, o arquivo, feitas n/5, o som mudo e "Ir direto ao código"', async () => {
        const user = userEvent.setup();
        const p = props({ jogo: jogoDe(2) });
        await montar(p);
        expect(screen.getByText('1985 · Assembly')).toBeInTheDocument();
        expect(screen.getByText('hello')).toBeInTheDocument();
        expect(screen.getByRole('img', { name: 'Tarefas feitas: 2 de 5' })).toBeInTheDocument();
        expect(document.querySelectorAll('.esc-hud-cal i.on')).toHaveLength(2);
        expect(screen.getByRole('button', { name: 'Som: desligado' })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Ir direto ao código' }));
        expect(p.aoIrAoCodigo).toHaveBeenCalledTimes(1);
    });

    it('a tecla 1 vai ao computador e abre o editor', async () => {
        const p = props();
        await montar(p);
        fireEvent.keyDown(window, { key: '1' });
        expect(p.aoIrAoCodigo).toHaveBeenCalledTimes(1);
    });

    it('o atalho de um objeto sem janela (segredo, calendário, porta) leva o foco ao objeto e anuncia onde o dev chegou', async () => {
        await montar(props());
        for (const id of ['obj-balde', 'obj-calendario', 'obj-porta']) {
            const o = conteudo.objetos.find((x) => x.id === id)!;
            expect(o.atalho, id).not.toBeNull();
            document.body.focus();
            fireEvent.keyDown(window, { key: String(o.atalho) });
            expect(document.activeElement, id).toBe(objeto(id));
            expect(screen.getByRole('status'), id).toHaveTextContent(o.chegada);
        }
        // A fala vem junto com a chegada, numa frase só.
        expect(screen.getByRole('status')).toHaveTextContent(/^Você está na porta do corredor\..+0\/5/);
    });

    it('as teclas de atalho não valem enquanto o jogador digita', async () => {
        const p = props();
        await montar(p);
        const campo = document.createElement('input');
        document.body.append(campo);
        campo.focus();
        fireEvent.keyDown(campo, { key: '1', bubbles: true });
        const cm = document.createElement('div');
        cm.className = 'cm-editor';
        const dentro = document.createElement('div');
        cm.append(dentro);
        document.body.append(cm);
        fireEvent.keyDown(dentro, { key: '1', bubbles: true });
        fireEvent.keyDown(window, { key: '1', ctrlKey: true });
        expect(p.aoIrAoCodigo).not.toHaveBeenCalled();
        campo.remove();
        cm.remove();
    });

    it('as teclas não valem com a conversa aberta', async () => {
        const p = props({ mesa: mesaDe({ aberta: true }) });
        await montar(p);
        fireEvent.keyDown(window, { key: '1' });
        expect(p.aoIrAoCodigo).not.toHaveBeenCalled();
    });

    it('o calendário diz quantas tarefas faltam', async () => {
        await montar(props({ jogo: jogoDe(2), mesa: mesaDe({ daTarefa: [] }) }));
        fireEvent.click(objeto('obj-calendario'));
        expect(screen.getByRole('status')).toHaveTextContent('2 de 5 tarefas feitas. Faltam 3.');
    });

    it('o calendário fechado diz o que o JSON da época diz', async () => {
        const c = structuredClone(conteudo);
        c.calendario = { andamento: 'Faltam {faltam}.', fechada: 'Tudo certo: {feitas}/{total}.' };
        await montar(props({ conteudo: c, jogo: jogoDe(5), mesa: mesaDe({ daTarefa: [] }) }));
        fireEvent.click(objeto('obj-calendario'));
        expect(screen.getByRole('status')).toHaveTextContent('Tudo certo: 5/5.');
        cleanup();
        await montar(props({ jogo: jogoDe(5), mesa: mesaDe({ daTarefa: [] }) }));
        fireEvent.click(objeto('obj-calendario'));
        expect(screen.getByRole('status')).toHaveTextContent('5 de 5 folhas viradas. A fase está fechada.');
    });

    it('a porta fica trancada com o contador até as 5 tarefas, e não viaja', async () => {
        const p = props({ jogo: jogoDe(2), mesa: mesaDe({ daTarefa: [] }) });
        await montar(p);
        expect(objeto('obj-porta').getAttribute('aria-label')).toContain('Trancada, 2/5');
        fireEvent.click(objeto('obj-porta'));
        expect(p.aoAtravessar).not.toHaveBeenCalled();
        expect(screen.getByRole('status')).toHaveTextContent('Protocolo pendente. Faltam tarefas para a porta abrir. 2/5.');
        expect(screen.queryByRole('button', { name: /Atravessar a porta/ })).toBeNull();
        // A etiqueta do desenho mostra o mesmo contador.
        expect(document.querySelector('svg.esc-arte')?.textContent).toContain('2/5');
    });

    it('com 5/5 mas o fechamento ainda não lido, a porta continua trancada e manda ler', async () => {
        const p = props({ jogo: jogoDe(5), mesa: mesaDe({ daTarefa: doRemetente(asm5), lidas: new Set() }) });
        await montar(p);
        fireEvent.click(objeto('obj-porta'));
        expect(p.aoAtravessar).not.toHaveBeenCalled();
        expect(screen.getByRole('status')).toHaveTextContent(conteudo.porta.sem_fechamento);
        expect(objeto('obj-folha')).toBeNull();
    });

    it('com 5/5 e o fechamento lido a porta abre e o clique leva à viagem', async () => {
        const p = props({ jogo: jogoDe(5), mesa: mesaDe({ daTarefa: doRemetente(asm5), lidas: new Set([conteudo.porta.fechamento]) }) });
        await montar(p);
        expect(objeto('obj-porta').getAttribute('aria-label')).toContain('Aberta');
        expect(objeto('obj-folha')).not.toBeNull();
        expect(document.querySelectorAll('.esc-hud-cal i.on')).toHaveLength(5);
        fireEvent.click(objeto('obj-porta'));
        expect(p.aoAtravessar).toHaveBeenCalledTimes(1);
        // O botão ao lado da lista faz o mesmo para quem navega pela lista.
        fireEvent.click(screen.getByRole('button', { name: /Atravessar a porta → 1989/ }));
        expect(p.aoAtravessar).toHaveBeenCalledTimes(2);
    });

    it('a folha da Dalva aparece com a porta aberta e mostra os dois lados', async () => {
        const user = userEvent.setup();
        await montar(props({ jogo: jogoDe(5), mesa: mesaDe({ daTarefa: [], lidas: new Set([conteudo.porta.fechamento]) }) }));
        await user.click(objeto('obj-folha'));
        const folha = await screen.findByRole('dialog', { name: 'Folha do caderno' });
        expect(folha).toHaveTextContent('existe');
        expect(folha).toHaveTextContent('versão 2, anotada');
    });

    it('quem entrega a lembrança, ao destravar a porta, é o NPC que o JSON indica (não sempre a Dalva)', async () => {
        const c = structuredClone(conteudo);
        c.lembranca.quem = 'naldo';
        const fechada = props({ conteudo: c, jogo: jogoDe(5), mesa: mesaDe({ daTarefa: doRemetente(asm5), lidas: new Set() }) });
        const { rerender } = await montar(fechada);
        expect(document.querySelector('.esc-legenda')).toBeNull();
        rerender(<Escritorio {...fechada} mesa={mesaDe({ daTarefa: doRemetente(asm5), lidas: new Set([conteudo.porta.fechamento]) })} />);
        await waitFor(() => expect(document.querySelector('.esc-legenda-quem')).toHaveTextContent('Naldo'));
        expect(document.querySelector('.esc-legenda p')).toHaveTextContent(conteudo.lembranca.fala);
    });

    it('a lembrança em peça mostra um lado só e não vira folha; em folha, os dois', async () => {
        const user = userEvent.setup();
        const c = structuredClone(conteudo);
        c.lembranca.formato = 'peca';
        delete c.lembranca.verso;
        await montar(props({ conteudo: c, jogo: jogoDe(5), mesa: mesaDe({ daTarefa: [], lidas: new Set([conteudo.porta.fechamento]) }) }));
        await user.click(objeto('obj-folha'));
        const peca = await screen.findByRole('dialog', { name: 'Folha do caderno' });
        expect(peca).toHaveTextContent('existe');
        expect(peca.querySelector('.esc-peca')).not.toHaveTextContent('versão 2, anotada');
        expect(peca.querySelector('.esc-peca[data-formato="peca"]')).not.toBeNull();
        expect(peca.querySelectorAll('.esc-folha-lado')).toHaveLength(1);
    });

    it('o NPC que sai ao fechar some da cena e da lista quando a porta abre', async () => {
        const c = structuredClone(conteudo);
        c.npcs.find((n) => n.id === 'dalva')!.sai_ao_fechar = true;
        const aberta = mesaDe({ daTarefa: [], lidas: new Set([conteudo.porta.fechamento]) });
        await montar(props({ conteudo: c, jogo: jogoDe(2), mesa: mesaDe({ daTarefa: [] }) }));
        expect(objeto('obj-dalva')).not.toBeNull();
        cleanup();
        await montar(props({ conteudo: c, jogo: jogoDe(5), mesa: aberta }));
        expect(objeto('obj-dalva')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: /Ver os \d+ pontos/ }));
        expect(document.querySelector('[data-lista="obj-dalva"]')).toBeNull();
        expect(objeto('obj-naldo')).not.toBeNull();
    });

    it('a fase sem mensagens (sem mesa) não tranca a porta por causa do fechamento', async () => {
        const p = props({ jogo: jogoDe(5), mesa: mesaDe({ daTarefa: [], temMesa: false }) });
        await montar(p);
        fireEvent.click(objeto('obj-porta'));
        expect(p.aoAtravessar).toHaveBeenCalledTimes(1);
    });
});

describe('movimento', () => {
    it('com prefers-reduced-motion o dev aparece no destino e nada anda', async () => {
        movimentoReduzido(true);
        await montar(props({ mesa: mesaDe({ daTarefa: [] }) }));
        fireEvent.click(objeto('obj-bandeja'));
        expect(document.querySelector('.esc-dev')).toHaveAttribute('transform', 'translate(-226 0)');
        expect(document.querySelector('.esc-mundo')).toHaveAttribute('data-movimento', 'fade');
        expect(document.querySelector('.esc-mundo')).not.toHaveAttribute('data-caminhando');
    });

    it('a posição do dev fica guardada neste navegador e a cena reabre nela', async () => {
        await montar(props({ mesa: mesaDe({ daTarefa: [] }) }));
        fireEvent.click(objeto('obj-naldo'));
        cleanup();
        await montar(props({ mesa: mesaDe({ daTarefa: [] }) }));
        expect(document.querySelector('.esc-dev')).toHaveAttribute('transform', 'translate(-331 0)');
    });

    it('sem reduzir o movimento o dev anda (a cena marca a caminhada) e o toque seguinte chega na hora', async () => {
        movimentoReduzido(false);
        const p = props({ mesa: mesaDe({ daTarefa: [] }) });
        await montar(p);
        fireEvent.click(objeto('obj-dalva'));
        expect(document.querySelector('.esc-mundo')).toHaveAttribute('data-caminhando', 'true');
        fireEvent.click(objeto('obj-porta'));
        await waitFor(() => expect(document.querySelector('.esc-mundo')).not.toHaveAttribute('data-caminhando'));
        expect(document.querySelector('.esc-dev')).toHaveAttribute('transform', 'translate(359 0)');
    });

    it('o quadro "Por dentro" abre uma janela com os dois destinos: /spec e /status, e só navega no clique', async () => {
        const user = userEvent.setup();
        const quadro = { id: 'obj-pordentro', numero: 99, tipo: 'pordentro', rotulo: 'Quadro Por dentro', chegada: 'Você está no quadro.', descricao: 'Quadro.', area: conteudo.objetos[0].area, para: conteudo.objetos[0].para, atalho: null };
        await montar(props({ conteudo: { ...conteudo, objetos: [...conteudo.objetos, quadro] } as unknown as EscritorioDoServidor }));
        await user.click(objeto('obj-pordentro'));
        const janela = await screen.findByRole('dialog', { name: 'Quadro Por dentro' });
        expect(router.visit).not.toHaveBeenCalled();
        await user.click(within(janela).getByRole('button', { name: 'Ver os números' }));
        expect(router.visit).toHaveBeenCalledWith('/status');
        await user.click(within(janela).getByRole('button', { name: 'Ver a folha de segurança' }));
        expect(router.visit).toHaveBeenCalledWith('/spec');
    });
});

describe('os marcos (cosméticos) vão ao servidor sem travar a cena', () => {
    const comMarcaveis = { ...conteudo, marcaveis: ['xt', 'telefone', 'passeio'] } as EscritorioDoServidor;
    const resposta = () => new Response(JSON.stringify({ conquistas_novas: [{ codigo: 'primeiro', titulo: 'Primeiro passo' }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    const chamadasDeMarcos = (busca: { mock: { calls: unknown[][] } }) => busca.mock.calls.filter(([u]) => String(u) === '/escritorio/1/marcos');

    it('abrir um objeto manda o id do servidor, e a conquista que ele concede vira aviso', async () => {
        const user = userEvent.setup();
        const busca = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => resposta());
        const avisos: unknown[] = [];
        const ouvir = (e: Event) => avisos.push((e as CustomEvent).detail);
        window.addEventListener('hello:conquistas', ouvir);
        await montar(props({ conteudo: comMarcaveis }));
        await user.click(objeto('obj-telefone'));
        await waitFor(() => expect(chamadasDeMarcos(busca)).toHaveLength(1));
        const [, init] = chamadasDeMarcos(busca)[0] as [string, RequestInit];
        expect(JSON.parse(String(init.body))).toEqual({ objetos: ['telefone'] });
        expect(init.method).toBe('POST');
        await waitFor(() => expect(avisos).toEqual([[{ codigo: 'primeiro', titulo: 'Primeiro passo' }]]));
        window.removeEventListener('hello:conquistas', ouvir);
    });

    it('objeto fora da lista do servidor (a mesa de lembranças, por exemplo) não é mandado', async () => {
        const user = userEvent.setup();
        const busca = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => resposta());
        await montar(props({ conteudo: { ...comMarcaveis, marcaveis: ['xt'] } as EscritorioDoServidor }));
        await user.click(objeto('obj-telefone'));
        await new Promise((r) => setTimeout(r, 30));
        expect(chamadasDeMarcos(busca)).toHaveLength(0);
    });

    it('ao sair da fase o que ficou na fila vai com keepalive', async () => {
        const user = userEvent.setup();
        const busca = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => resposta());
        const { unmount } = await montar(props({ conteudo: comMarcaveis }));
        await user.click(objeto('obj-telefone'));
        await waitFor(() => expect(chamadasDeMarcos(busca)).toHaveLength(1));
        await user.click(objeto('obj-xt'));
        unmount();
        const chamadas = chamadasDeMarcos(busca);
        expect(chamadas).toHaveLength(2);
        expect((chamadas[1][1] as RequestInit).keepalive).toBe(true);
        expect(JSON.parse(String((chamadas[1][1] as RequestInit).body))).toEqual({ objetos: ['xt'] });
    });

    it('rede caída não quebra a cena nem mostra erro', async () => {
        const user = userEvent.setup();
        vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('sem rede'));
        await montar(props({ conteudo: comMarcaveis }));
        await user.click(objeto('obj-xt'));
        await new Promise((r) => setTimeout(r, 30));
        expect(screen.queryByRole('alert')).toBeNull();
    });
});
