import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MensagemDeTarefa } from '../../canais/tipos';
import type { TarefaDoJogo } from '../../tipos';
import Escritorio from '../Escritorio';
import type { JogoDoEscritorio, MesaDoEscritorio, PropsDoEscritorio } from '../Escritorio';
import { carregarEscritorio } from '../registro';
import { vizinhoNaDirecao } from '../motor/teclado';
import type { Direcao } from '../motor/teclado';
import type { EscritorioDoServidor, ObjetoDoEscritorio } from '../tipos';
import { cenarioDe, Cenario1989, Dev1989 } from './Arte1989';
import conteudoJson from '../../../../docs/escritorios/1989.json';
import cenaSvg from '../../../../docs/v2/telas/1989/cena.svg?raw';
import c3 from '../../../../docs/mensagens/c-3.json';
import c5 from '../../../../docs/mensagens/c-5.json';
import arteFonte from './Arte1989.tsx?raw';

const conteudo = { ...conteudoJson, passeio_tarefas: ['asm-1', 'c-1'] } as unknown as EscritorioDoServidor;
const doRemetente = (l: unknown) => (l as MensagemDeTarefa[]).filter((m) => m.de.id !== 'voce');
const tarefas = [1, 2, 3, 4, 5].map((n) => ({ id: `c-${n}`, nome: `Tarefa ${n}` })) as unknown as TarefaDoJogo[];

function jogoDe(feitas: number, extra: Partial<JogoDoEscritorio> = {}): JogoDoEscritorio {
    return {
        tarefa: tarefas[Math.min(feitas, 4)],
        indice: Math.min(feitas, 4),
        totalDeTarefas: 5,
        etapaAtual: 1,
        progressoDe: (id: string) => ({ concluida: Number(id.slice(2)) <= feitas, etapas: 0, dicas: { liberadas: [], total: 3, proxima: null, tentativas: 2, gasto: 0 } }),
        resposta: null,
        modo: 'normal',
        dificuldade: null,
        ...extra,
    } as JogoDoEscritorio;
}

function mesaDe(extra: Partial<MesaDoEscritorio> = {}): MesaDoEscritorio {
    return { daTarefa: doRemetente(c3), lidas: new Set<string>(), abrirMesa: vi.fn(), aberta: false, naoLidas: 3, temMesa: true, ...extra } as MesaDoEscritorio;
}

function props(extra: Partial<PropsDoEscritorio> = {}): PropsDoEscritorio {
    return {
        conteudo,
        fase: { numero: 2, tarefas },
        jogo: jogoDe(2),
        mesa: mesaDe(),
        arquivo: 'hello.c',
        logado: true,
        destinoDaPorta: '2000',
        aoIrAoCodigo: vi.fn(),
        aoAtravessar: vi.fn(),
        aoAbrirPasseio: vi.fn(),
        ...extra,
    };
}

async function montar(p: PropsDoEscritorio = props()) {
    const r = render(<Escritorio {...p} />);
    await screen.findByRole('group', { name: /Laboratório do disquete, 1989/ });
    return { ...r, p };
}

const objeto = (id: string) => document.querySelector<HTMLButtonElement>(`.esc-obj[data-objeto="${id}"]`)!;

beforeEach(() => {
    window.localStorage.clear();
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('o pacote de 1989', () => {
    it('traz a pílula e escolhe a variante do cenário pelo progresso', async () => {
        const pacote = await carregarEscritorio(1989)!;
        expect(pacote.pilula).toBe('1989 · C');
        expect(pacote.epocaDoCenario(0, false)).toBe('jan');
        expect(pacote.epocaDoCenario(1, false)).toBe('jan');
        expect(pacote.epocaDoCenario(2, false)).toBe('mar');
        expect(pacote.epocaDoCenario(5, false)).toBe('mar');
        expect(pacote.epocaDoCenario(5, true)).toBe('dez');
        expect(cenarioDe(5)).toBe('dez');
    });
});

describe('a arte de 1989 é só desenho', () => {
    it.each([
        ['Arte1989.tsx', arteFonte],
        ['docs/v2/telas/1989/cena.svg', cenaSvg],
    ])('%s não tem script, evento, link nem foreignObject', (_nome, fonte) => {
        const texto = fonte.replace(/^\s*\/\/.*$/gm, '');
        expect(texto).not.toMatch(/<script/i);
        expect(texto).not.toMatch(/\son[a-z]+\s*=/i);
        expect(texto).not.toMatch(/foreignObject/i);
        expect(texto).not.toMatch(/javascript:/i);
        expect(texto).not.toMatch(/\b(x?link:)?href\s*=/i);
        expect(texto).not.toMatch(/dangerouslySetInnerHTML/);
        expect(texto).not.toMatch(/<(iframe|object|embed|image|use)\b/i);
    });

    const nos = (e: 'jan' | 'mar' | 'dez', feitas: number) => {
        const { container, unmount } = render(
            <svg>
                <Cenario1989 epoca={e} feitas={feitas} />
                <Dev1989 />
            </svg>,
        );
        const n = container.querySelectorAll('*').length;
        unmount();
        return n;
    };

    it('o que a cena desenha em cada estado fica dentro do orçamento de nós do 1985 (600)', () => {
        for (const n of [nos('jan', 0), nos('mar', 3), nos('dez', 5)]) {
            expect(n).toBeLessThan(600);
            expect(n).toBeGreaterThan(100);
        }
    });

    it('o contador da porta e os quadradinhos do cartaz seguem as tarefas feitas', () => {
        for (const feitas of [0, 1, 2, 4]) {
            const { container, unmount } = render(
                <svg>
                    <Cenario1989 epoca={cenarioDe(feitas)} feitas={feitas} />
                </svg>,
            );
            expect(container.textContent).toContain(`${feitas}/5`);
            expect(container.querySelectorAll('rect[width="22"][height="14"][fill="#3E7D4A"]')).toHaveLength(feitas);
            expect(container.querySelectorAll('rect[width="22"][height="14"][fill="#F5F0E0"]')).toHaveLength(5 - feitas);
            unmount();
        }
    });

    it('só dezembro tem a porta aberta, o rádio mudo, o disquete na mesa e os boletins a mais', () => {
        const texto = (e: 'jan' | 'mar' | 'dez') => {
            const { container, unmount } = render(
                <svg>
                    <Cenario1989 epoca={e} feitas={5} />
                </svg>,
            );
            const r = { texto: container.textContent ?? '', boletins: container.querySelectorAll('rect[x="952"][y="508"]').length, trancada: container.querySelectorAll('rect[fill="#2F5F39"][rx="4"]').length };
            unmount();
            return r;
        };
        const mar = texto('mar');
        const dez = texto('dez');
        expect(mar.texto).not.toContain('NÃO FORMATAR');
        expect(mar.texto).not.toContain('mudo');
        expect(mar.boletins).toBe(0);
        expect(mar.trancada).toBeGreaterThan(0);
        expect(dez.texto).toContain('NÃO FORMATAR');
        expect(dez.texto).toContain('mudo');
        expect(dez.boletins).toBe(1);
        expect(dez.trancada).toBe(0);
    });

    it('a tela do PC tem a etiqueta do Hello, onde o Passeio fica', () => {
        const { container } = render(
            <svg>
                <Cenario1989 epoca="mar" feitas={2} />
            </svg>,
        );
        expect(container.textContent).toContain('Hello');
        expect(container.textContent).toContain('Sala do Beto');
    });
});

describe('a cena de 1989 montada pelo motor', () => {
    it('é um grupo com o nome da época e do progresso, e o dev anda no desenho decorativo', async () => {
        await montar(props({ jogo: jogoDe(2) }));
        expect(screen.getByRole('group', { name: 'Laboratório do disquete, 1989, 2 de 5 tarefas' })).toBeInTheDocument();
        expect(document.querySelector('svg.esc-arte')).toHaveAttribute('aria-hidden', 'true');
        expect(document.querySelector('.esc-dev')?.closest('[aria-hidden="true"]')).not.toBeNull();
        expect(screen.getByText('1989 · C')).toBeInTheDocument();
    });

    it('a lista "Aqui perto" mostra os mesmos objetos da cena, e a lembrança só existe depois da porta', async () => {
        const user = userEvent.setup();
        await montar(props({ jogo: jogoDe(0) }));
        await user.click(screen.getByRole('button', { name: /Ver os \d+ pontos/ }));
        const daCena = [...document.querySelectorAll('.esc-obj')].map((b) => b.getAttribute('data-objeto')).sort();
        const daLista = [...document.querySelectorAll('.esc-perto-item')].map((b) => b.getAttribute('data-lista')).sort();
        expect(daLista).toEqual(daCena);
        // 16 pontos menos o disquete (só ao fechar a fase); o Hello aparece porque c-1 está na trilha do Passeio.
        expect(daCena).toHaveLength(15);
        expect(daCena).not.toContain('obj-disquete');
        expect(daCena).toContain('obj-passeio');
    });

    it('Passeio só nas tarefas da trilha: em c-3 o Hello não aparece', async () => {
        await montar(props({ jogo: jogoDe(2) }));
        expect(objeto('obj-passeio')).toBeNull();
    });

    it('o PC e a prateleira levam ao editor e ao guia de C', async () => {
        const p = props({ jogo: jogoDe(2, { dificuldade: { guia: true, linguagem: 'c' } as never }) });
        await montar(p);
        fireEvent.click(objeto('obj-pc'));
        expect(p.aoIrAoCodigo).toHaveBeenCalled();
        fireEvent.click(objeto('obj-estante'));
        expect(await screen.findByRole('dialog', { name: /Prateleira/ })).toBeInTheDocument();
    });

    it('na prateleira do Difícil não há guia', async () => {
        await montar(props({ jogo: jogoDe(2, { modo: 'dificil' }) }));
        fireEvent.click(objeto('obj-estante'));
        expect(screen.getByRole('status')).toHaveTextContent('Neste modo a estante não tem guia');
    });
});

describe('canais de 1989', () => {
    it('a tecla 2 vai ao fax e abre o fax do Seu Orestes que o jogo já tem (a demanda de c-3)', async () => {
        const p = props();
        await montar(p);
        fireEvent.keyDown(window, { key: '2' });
        expect(p.mesa.abrirMesa).toHaveBeenCalledWith('c-3-demanda');
        expect(screen.getByRole('status')).toHaveTextContent('Você está no fax.');
    });

    it('a BBS abre a conversa da Vânia (c-3-e3) e o NPC Beto não tem nada não lido nela', async () => {
        const p = props();
        await montar(p);
        fireEvent.click(objeto('obj-bbs'));
        expect(p.mesa.abrirMesa).toHaveBeenCalledWith('c-3-e3');
    });

    it('cada objeto de canal abre a conversa certa de c-3', async () => {
        const esperado: Record<string, string> = { 'obj-fax': 'c-3-demanda', 'obj-bandeja': 'c-3-fim', 'obj-bbs': 'c-3-e3', 'obj-mural': 'c-3-e1', 'obj-telefone': 'c-3-e2' };
        for (const [id, mensagem] of Object.entries(esperado)) {
            const p = props();
            await montar(p);
            fireEvent.click(objeto(id));
            expect(p.mesa.abrirMesa).toHaveBeenCalledWith(mensagem);
            cleanup();
        }
    });

    it('a impressora é um canal de listagem: sem mensagem em c-3, diz que não há nada; em c-4 abre a da Vânia', async () => {
        const p = props();
        await montar(p);
        fireEvent.click(objeto('obj-impressora'));
        expect(p.mesa.abrirMesa).not.toHaveBeenCalled();
        expect(screen.getByRole('status')).toHaveTextContent('Impressora de listagem: nada por aqui agora.');
        cleanup();

        const c4 = (await import('../../../../docs/mensagens/c-4.json')).default;
        const q = props({ jogo: jogoDe(3), mesa: mesaDe({ daTarefa: doRemetente(c4) }) });
        await montar(q);
        fireEvent.click(objeto('obj-impressora'));
        expect(q.mesa.abrirMesa).toHaveBeenCalledWith('c-4-e1');
    });
});

describe('NPCs de 1989', () => {
    it('a Vânia abre o mural de bilhetes (o `abre` do JSON, e não a BBS que vem primeiro) e o Beto abre a BBS; sem mensagem nova, falam o bordão', async () => {
        const p = props();
        await montar(p);
        fireEvent.click(objeto('obj-vania'));
        expect(p.mesa.abrirMesa).toHaveBeenLastCalledWith('c-3-e1');
        cleanup();

        // O Beto só escreve na BBS: enquanto há mensagem não lida nela, abre a BBS. Lida, volta ao bordão.
        const q = props();
        await montar(q);
        fireEvent.click(objeto('obj-beto'));
        expect(q.mesa.abrirMesa).toHaveBeenLastCalledWith('c-3-e3');
        cleanup();

        const r = props({ mesa: mesaDe({ lidas: new Set(['c-3-e3']) }) });
        await montar(r);
        fireEvent.click(objeto('obj-beto'));
        expect(r.mesa.abrirMesa).not.toHaveBeenCalled();
        expect(screen.getByRole('status')).toHaveTextContent(/Em Pascal isso já saía certo/);
    });

    it('a fala do NPC nunca é pista: não cita a tarefa nem o código', () => {
        for (const npc of conteudo.npcs) {
            const falas = [npc.bordao, ...Object.values(npc.reacoes)].join(' ');
            expect(falas).not.toMatch(/\b(malloc|free|NULL|sizeof|printf|ponteiro|lista|vetor)\b/i);
        }
    });
});

describe('segredos, calendário e porta de 1989', () => {
    it('o rádio e o cartão falam; o calendário conta as tarefas', async () => {
        await montar(props({ jogo: jogoDe(2) }));
        fireEvent.click(objeto('obj-radio'));
        expect(screen.getByRole('status')).toHaveTextContent(conteudo.segredo.falas[0]);
        fireEvent.click(objeto('obj-cartao'));
        expect(screen.getByRole('status')).toHaveTextContent(conteudo.segredo.falas[1]);
        fireEvent.click(objeto('obj-cartaz'));
        expect(screen.getByRole('status')).toHaveTextContent('2 de 5 tarefas feitas. Faltam 3.');
    });

    it('a porta está trancada com 2/5, pede o fechamento com 5/5 e só abre depois do bilhete da Vânia', async () => {
        const p = props({ jogo: jogoDe(2) });
        await montar(p);
        fireEvent.click(objeto('obj-porta'));
        expect(screen.getByRole('status')).toHaveTextContent(conteudo.porta.trancada);
        expect(p.aoAtravessar).not.toHaveBeenCalled();
        cleanup();

        const todas = doRemetente(c5);
        const fim = todas.find((m) => m.id === 'c-5-fim')!;
        const q = props({ jogo: jogoDe(5), mesa: mesaDe({ daTarefa: todas, lidas: new Set() }) });
        await montar(q);
        fireEvent.click(objeto('obj-porta'));
        expect(screen.getByRole('status')).toHaveTextContent(conteudo.porta.sem_fechamento);
        expect(q.aoAtravessar).not.toHaveBeenCalled();
        cleanup();

        const r = props({ jogo: jogoDe(5), mesa: mesaDe({ daTarefa: todas, lidas: new Set([fim.id]) }) });
        await montar(r);
        fireEvent.click(objeto('obj-porta'));
        expect(r.aoAtravessar).toHaveBeenCalled();
    });

    it('com a porta aberta o disquete da Vânia aparece e abre a lembrança', async () => {
        const todas = doRemetente(c5);
        const p = props({ jogo: jogoDe(5), mesa: mesaDe({ daTarefa: todas, lidas: new Set(['c-5-fim']) }) });
        await montar(p);
        const disquete = objeto('obj-disquete');
        expect(disquete).not.toBeNull();
        fireEvent.click(disquete);
        const janela = await screen.findByRole('dialog', { name: /Disquete da Vânia/ });
        expect(within(janela).getByText('hello.c')).toBeInTheDocument();
        expect(within(janela).getByText('NÃO FORMATAR')).toBeInTheDocument();
    });
});

describe('o teclado em 1989', () => {
    const objetos = conteudoJson.objetos as unknown as ObjetoDoEscritorio[];

    it('todo objeto é alcançável só pelas setas, partindo do PC', () => {
        const direcoes: Direcao[] = ['esquerda', 'direita', 'cima', 'baixo'];
        const vistos = new Set<string>(['obj-pc']);
        const fila = ['obj-pc'];
        while (fila.length) {
            const atual = fila.shift()!;
            for (const d of direcoes) {
                const v = vizinhoNaDirecao(objetos, atual, d);
                if (v && !vistos.has(v.id)) {
                    vistos.add(v.id);
                    fila.push(v.id);
                }
            }
        }
        expect([...vistos].sort()).toEqual(objetos.map((o) => o.id).sort());
    });

    it('as áreas ficam dentro da cena e o dev começa no ponto da âncora', () => {
        const { largura, altura } = conteudoJson.cena;
        for (const o of objetos) {
            expect(o.area.x + o.area.w).toBeLessThanOrEqual(largura);
            expect(o.area.y + o.area.h).toBeLessThanOrEqual(altura);
        }
        const inicio = conteudoJson.waypoints.find((w) => w.id === conteudoJson.dev.inicio)!;
        expect([inicio.x, inicio.y]).toEqual(conteudoJson.dev.ancora);
    });
});
