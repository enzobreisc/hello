import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MensagemDeTarefa } from '../../canais/tipos';
import type { TarefaDoJogo } from '../../tipos';
import md1 from '../../../../docs/mensagens/md-1.json';
import md3 from '../../../../docs/mensagens/md-3.json';
import md5 from '../../../../docs/mensagens/md-5.json';
import conteudoJson from '../../../../docs/escritorios/2026.json';
import cenaSvg from '../../../../docs/v2/telas/2026/cena.svg?raw';
import Escritorio from '../Escritorio';
import type { JogoDoEscritorio, MesaDoEscritorio, PropsDoEscritorio } from '../Escritorio';
import { caminhoMaisCurto, construirGrafo } from '../motor/grafo';
import { mensagemParaAbrir, objetoDoCanalDoNpc } from '../motor/estado';
import { vizinhoNaDirecao } from '../motor/teclado';
import { carregarEscritorio } from '../registro';
import type { EscritorioDoServidor, ObjetoDoEscritorio } from '../tipos';
import arteFonte from './Arte2026.tsx?raw';
import { Cenario2026, cenarioDe, Dev2026 } from './Arte2026';
import { lembrancasDaPagina } from './index';

// A página do Inertia: o pacote de 2026 lê dela as lembranças que o servidor derivou. `fora` simula a arte sem página.
const pagina = vi.hoisted(() => ({ fora: false, props: {} as Record<string, unknown> }));
vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    router: { post: vi.fn(), visit: vi.fn() },
    usePage: () => {
        if (pagina.fora) throw new Error('usePage must be used within the Inertia component');
        return { props: pagina.props };
    },
}));

const conteudo = { ...conteudoJson, passeio_tarefas: ['md-1', 'md-2'] } as unknown as EscritorioDoServidor;
const objetos = conteudo.objetos as unknown as ObjetoDoEscritorio[];
const doRemetente = (l: unknown) => (l as MensagemDeTarefa[]).filter((m) => m.de.id !== 'voce');
const emBranco = (n: number) => document.querySelectorAll('rect[stroke-dasharray]').length === n;

describe('o contrato de 2026 no motor', () => {
    const g = construirGrafo(conteudo.waypoints, conteudo.ligacoes);

    it('tem os 17 pontos (16 do plano e o quadro Por dentro) e o grafo é conexo, com todo objeto parando num waypoint que existe', () => {
        expect(objetos.map((o) => o.numero)).toEqual(Array.from({ length: 17 }, (_, i) => i + 1));
        for (const w of conteudo.waypoints) expect(caminhoMaisCurto(g, conteudo.dev.inicio, w.id).length).toBeGreaterThan(0);
        for (const o of objetos) expect(g.pontos.has(o.para)).toBe(true);
        expect(g.pontos.has(conteudo.dev.inicio)).toBe(true);
        expect(conteudo.dev.ancora).toEqual([g.pontos.get(conteudo.dev.inicio)!.x, g.pontos.get(conteudo.dev.inicio)!.y]);
    });

    it('de qualquer objeto dá para chegar a todos os outros só com as setas', () => {
        const alcancados = new Set<string>([objetos[0].id]);
        const fila = [objetos[0].id];
        while (fila.length) {
            const atual = fila.shift()!;
            for (const d of ['esquerda', 'direita', 'cima', 'baixo'] as const) {
                const v = vizinhoNaDirecao(objetos, atual, d);
                if (v && !alcancados.has(v.id)) {
                    alcancados.add(v.id);
                    fila.push(v.id);
                }
            }
        }
        expect([...alcancados].sort()).toEqual(objetos.map((o) => o.id).sort());
    });

    it('cada NPC abre a conversa pelo objeto do canal dele', () => {
        const npc = (id: string) => conteudo.npcs.find((n) => n.id === id)!;
        expect(objetoDoCanalDoNpc(conteudo, npc('tania'))?.id).toBe('obj-chat');
        expect(objetoDoCanalDoNpc(conteudo, npc('caio'))?.id).toBe('obj-chat');
        expect(objetoDoCanalDoNpc(conteudo, npc('neide'))?.id).toBe('obj-chat');
        expect(objetoDoCanalDoNpc(conteudo, npc('otavio'))?.id).toBe('obj-celular');
    });

    it('a demanda de md-3 chega no Painel de alertas, e a de md-5 no celular do Otávio', () => {
        const alertas = objetos.find((o) => o.id === 'obj-alertas')!;
        const celular = objetos.find((o) => o.id === 'obj-celular')!;
        expect(mensagemParaAbrir(alertas, doRemetente(md3), new Set())?.canal).toBe('alerta');
        expect(mensagemParaAbrir(celular, doRemetente(md5), new Set())?.de.id).toBe('otavio');
        expect(mensagemParaAbrir(celular, doRemetente(md1), new Set())?.canal).toBe('celular');
    });

    it('as áreas dos objetos de canal e dos NPCs não se cobrem de forma que um esconda o outro', () => {
        const dentro = (a: ObjetoDoEscritorio['area'], b: ObjetoDoEscritorio['area']) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
        // Só o notebook e o Hello podem ficar por cima de uma área maior (o monitor); NPC, celular e Otávio não se tocam.
        for (const a of objetos.filter((o) => ['obj-celular', 'obj-otavio', 'obj-email'].includes(o.id)))
            for (const b of objetos.filter((o) => o.id !== a.id && ['obj-celular', 'obj-otavio', 'obj-email'].includes(o.id))) expect(dentro(a.area, b.area)).toBe(false);
        const sobrepoe = (a: ObjetoDoEscritorio['area'], b: ObjetoDoEscritorio['area']) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
        const npcs = objetos.filter((o) => o.tipo === 'npc' && o.id !== 'obj-otavio');
        for (const a of npcs) for (const b of npcs) if (a.id < b.id) expect(sobrepoe(a.area, b.area)).toBe(false);
        expect(sobrepoe(objetos.find((o) => o.id === 'obj-celular')!.area, objetos.find((o) => o.id === 'obj-otavio')!.area)).toBe(false);
    });
});

describe('a arte de 2026 é só desenho', () => {
    it.each([
        ['Arte2026.tsx', arteFonte],
        ['docs/v2/telas/2026/cena.svg', cenaSvg],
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

    const contar = (epoca: 'jan' | 'mar' | 'dez', lembrancas: number[] = [1, 2, 3, 4, 5]) => {
        const { container, unmount } = render(
            <svg>
                <Cenario2026 epoca={epoca} feitas={2} lembrancas={lembrancas} />
                <Dev2026 />
            </svg>,
        );
        const n = container.querySelectorAll('*').length;
        const texto = container.textContent ?? '';
        const vazias = container.querySelectorAll('rect[stroke-dasharray]').length;
        unmount();
        return { n, texto, vazias };
    };

    it('o que a cena desenha em cada estado fica dentro do orçamento de nós (o teto de 600 é o do 1985)', () => {
        for (const e of ['jan', 'mar', 'dez'] as const) {
            const { n } = contar(e);
            expect(n).toBeLessThan(600);
            expect(n).toBeGreaterThan(100);
        }
    });

    it('o relógio da parede mostra a hora de cada estado, e o Painel muda no 5/5', () => {
        expect(contar('jan').texto).toContain('17:40');
        expect(contar('mar').texto).toContain('17:51');
        expect(contar('mar').texto).toContain('8.700 de 10.000 tokens');
        expect(contar('dez').texto).toContain('18:28');
        expect(contar('dez').texto).toContain('login no ar');
        expect(contar('dez').texto).not.toContain('8.700');
    });

    it('a etiqueta da porta mostra as tarefas feitas e, aberta, 5/5', () => {
        const { container } = render(
            <svg>
                <Cenario2026 epoca="jan" feitas={3} />
            </svg>,
        );
        expect(container.textContent).toContain('3/5');
        cleanup();
        expect(contar('dez').texto).toContain('5/5');
    });

    it('os três NPCs estão na cena até o 5/5, quando todos saem', () => {
        for (const nome of ['Tânia', 'Caio', 'Neide']) {
            expect(contar('mar').texto).toContain(nome);
            expect(contar('jan').texto).toContain(nome);
            expect(contar('dez').texto).not.toContain(nome);
        }
    });

    it('cenarioDe: janeiro até 1 tarefa, março de 2 a 4, dezembro com 5', () => {
        expect([0, 1, 2, 4, 5].map(cenarioDe)).toEqual(['jan', 'jan', 'mar', 'mar', 'dez']);
    });
});

describe('a parede de lembranças', () => {
    const montarParede = (epoca: 'jan' | 'mar' | 'dez', lembrancas?: number[]) =>
        render(
            <svg>
                <Cenario2026 epoca={epoca} feitas={5} lembrancas={lembrancas} />
            </svg>,
        );

    it('sem lembrança, ou antes do 5/5, as cinco molduras ficam vazias', () => {
        montarParede('dez', []);
        expect(emBranco(5)).toBe(true);
        cleanup();
        montarParede('dez');
        expect(emBranco(5)).toBe(true);
        cleanup();
        montarParede('mar', [1, 2, 3, 4, 5]);
        expect(emBranco(5)).toBe(true);
        cleanup();
        montarParede('jan', [1, 2, 3, 4, 5]);
        expect(emBranco(5)).toBe(true);
    });

    it('no 5/5 só se enchem as molduras das lembranças que o jogador ganhou', () => {
        montarParede('dez', [1, 4]);
        expect(emBranco(3)).toBe(true);
        cleanup();
        montarParede('dez', [1, 2, 3, 4, 5]);
        expect(emBranco(0)).toBe(true);
        cleanup();
        // Número que não é de uma época (ou repetido) não enche nada.
        montarParede('dez', [0, 6, 99, 4, 4]);
        expect(emBranco(4)).toBe(true);
    });

    it('lê da página o que o servidor derivou: as fases ganhas viram molduras cheias, e nada além', () => {
        pagina.fora = false;
        pagina.props = { escritorio: { estado: { lembrancas: [{ fase: 1, codigo: 'folha-dalva', titulo: 'x' }, { fase: 3, codigo: 'cracha-kelly', titulo: 'y' }] } } };
        return carregarEscritorio(2026)!.then((p) => {
            render(
                <svg>
                    <p.Cenario epoca="dez" feitas={5} />
                </svg>,
            );
            expect(emBranco(3)).toBe(true);
            cleanup();
            render(
                <svg>
                    <p.Cenario epoca="mar" feitas={4} />
                </svg>,
            );
            expect(emBranco(5)).toBe(true);
        });
    });

    it('fora de uma página do Inertia, ou com prop torta, a parede fica vazia e nada quebra', async () => {
        const p = (await carregarEscritorio(2026))!;
        pagina.fora = true;
        render(
            <svg>
                <p.Cenario epoca="dez" feitas={5} />
            </svg>,
        );
        expect(emBranco(5)).toBe(true);
        pagina.fora = false;
        expect(lembrancasDaPagina(undefined)).toEqual([]);
        expect(lembrancasDaPagina({})).toEqual([]);
        expect(lembrancasDaPagina({ escritorio: null })).toEqual([]);
        expect(lembrancasDaPagina({ escritorio: { estado: { lembrancas: 'tudo' as never } } })).toEqual([]);
        expect(lembrancasDaPagina({ escritorio: { estado: { lembrancas: [{ fase: 2 }, { fase: '3' as never }, null as never, { fase: 1.5 }] } } })).toEqual([2]);
    });

    it('o pacote traz a pílula da época e só abre o cenário de dezembro com a porta aberta', async () => {
        const p = (await carregarEscritorio(2026))!;
        expect(p.pilula).toBe('2026 · Agentes de IA');
        expect([0, 1].map((n) => p.epocaDoCenario(n, false))).toEqual(['jan', 'jan']);
        expect([2, 4, 5].map((n) => p.epocaDoCenario(n, false))).toEqual(['mar', 'mar', 'mar']);
        expect(p.epocaDoCenario(5, true)).toBe('dez');
    });
});

describe('o escritório de 2026 montado', () => {
    const tarefas = [1, 2, 3, 4, 5].map((n) => ({ id: `md-${n}`, nome: `Tarefa ${n}` })) as unknown as TarefaDoJogo[];
    const jogoDe = (feitas: number): JogoDoEscritorio =>
        ({
            tarefa: tarefas[Math.min(feitas, 4)],
            indice: Math.min(feitas, 4),
            totalDeTarefas: 5,
            etapaAtual: 1,
            progressoDe: (id: string) => ({ concluida: Number(id.slice(3)) <= feitas, etapas: 0, dicas: { liberadas: [], total: 3, proxima: null, tentativas: 0, gasto: 0 } }),
            resposta: null,
            modo: 'normal',
            dificuldade: null,
        }) as JogoDoEscritorio;
    const mesaDe = (lista: unknown, lidas: string[] = []): MesaDoEscritorio => ({ daTarefa: doRemetente(lista), lidas: new Set(lidas), abrirMesa: vi.fn(), aberta: false, naoLidas: 2, temMesa: true }) as unknown as MesaDoEscritorio;
    const props = (extra: Partial<PropsDoEscritorio> = {}): PropsDoEscritorio => ({
        conteudo,
        fase: { numero: 6, tarefas },
        jogo: jogoDe(2),
        mesa: mesaDe(md3),
        arquivo: 'hello.md',
        logado: true,
        destinoDaPorta: 'o final',
        aoIrAoCodigo: vi.fn(),
        aoAtravessar: vi.fn(),
        aoAbrirPasseio: vi.fn(),
        ...extra,
    });
    const montar = async (p: PropsDoEscritorio) => {
        const r = render(<Escritorio {...p} />);
        await screen.findByRole('group', { name: /Andar do Time de Produto, 2026/ });
        return r;
    };
    const objeto = (id: string) => document.querySelector<HTMLButtonElement>(`.esc-obj[data-objeto="${id}"]`);

    beforeEach(() => {
        window.localStorage.clear();
        pagina.fora = false;
        pagina.props = { escritorio: { estado: { lembrancas: [{ fase: 1 }, { fase: 4 }] } } };
        window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
    });
    afterEach(cleanup);

    it('mostra a pílula, a cena com o progresso e os 16 pontos de antes do fim (a parede só aparece com a porta aberta)', async () => {
        await montar(props());
        expect(screen.getByText('2026 · Agentes de IA')).toBeInTheDocument();
        expect(screen.getByRole('group', { name: 'Andar do Time de Produto, 2026, 2 de 5 tarefas' })).toBeInTheDocument();
        expect(document.querySelectorAll('.esc-obj')).toHaveLength(15);
        expect(objeto('obj-lembrancas')).toBeNull();
        expect(objeto('obj-passeio')).toBeNull();
        expect(screen.getByRole('button', { name: /^Painel de alertas\. Tela de alertas.*mensage/ })).toBeInTheDocument();
    });

    it('o Hello só oferece o Passeio nas tarefas que têm Passeio', async () => {
        await montar(props({ jogo: jogoDe(0), mesa: mesaDe(md1) }));
        expect(objeto('obj-passeio')).not.toBeNull();
        expect(document.querySelectorAll('.esc-obj')).toHaveLength(16);
    });

    it('com 5/5 mas sem ler o fechamento da Tânia, a porta continua trancada e a parede não aparece', async () => {
        await montar(props({ jogo: jogoDe(5), mesa: mesaDe(md5, []) }));
        expect(screen.queryByText(/Atravessar a porta/)).toBeNull();
        expect(objeto('obj-lembrancas')).toBeNull();
        expect(objeto('obj-porta')!.getAttribute('aria-label')).toContain('Trancada, falta ler o fechamento');
    });

    it('com 5/5 e o fechamento lido, a porta abre para o final e a parede de lembranças aparece, com a cena de dezembro', async () => {
        const aoAtravessar = vi.fn();
        const user = userEvent.setup();
        await montar(props({ jogo: jogoDe(5), mesa: mesaDe(md5, ['md-5-fim']), aoAtravessar }));
        const atravessar = screen.getByRole('button', { name: /Atravessar a porta → o final/ });
        await user.click(atravessar);
        expect(aoAtravessar).toHaveBeenCalledTimes(1);
        expect(objeto('obj-lembrancas')).not.toBeNull();
        expect(document.querySelector('svg.esc-arte')!.textContent).toContain('18:28');
        // A parede: as molduras de 1985 e 2005 cheias, as outras três vazias.
        expect(emBranco(3)).toBe(true);
    });

    it('com a porta aberta a sala está vazia: os quatro NPCs saíram da cena e da lista, e antes disso estão lá', async () => {
        await montar(props({ jogo: jogoDe(5), mesa: mesaDe(md5, []) }));
        for (const id of ['obj-tania', 'obj-caio', 'obj-neide', 'obj-otavio']) expect(objeto(id)).not.toBeNull();
        cleanup();
        await montar(props({ jogo: jogoDe(5), mesa: mesaDe(md5, ['md-5-fim']) }));
        for (const id of ['obj-tania', 'obj-caio', 'obj-neide', 'obj-otavio']) {
            expect(objeto(id)).toBeNull();
            expect(document.querySelector(`[data-lista="${id}"]`)).toBeNull();
        }
        // Os objetos continuam: o notebook, o chat e a porta.
        expect(objeto('obj-notebook')).not.toBeNull();
        expect(objeto('obj-porta')).not.toBeNull();
    });

    it('a parede abre a janela com o texto do contrato', async () => {
        const user = userEvent.setup();
        await montar(props({ jogo: jogoDe(5), mesa: mesaDe(md5, ['md-5-fim']) }));
        await user.click(objeto('obj-lembrancas')!);
        expect(await screen.findByText(conteudo.lembranca.frente)).toBeInTheDocument();
        expect(screen.getAllByText(conteudo.lembranca.fala).length).toBeGreaterThan(0);
    });

    it('a planta responde com as falas do segredo, em ordem', async () => {
        await montar(props());
        const vistas: string[] = [];
        for (let i = 0; i < 3; i++) {
            fireEvent.click(objeto('obj-planta')!);
            vistas.push(document.querySelector('.esc-legenda p')!.textContent!);
        }
        expect(vistas).toEqual(conteudo.segredo.falas.slice(0, 3));
    });

    it('o atalho do teclado vai ao notebook e o botão de código existe sempre', async () => {
        const aoIrAoCodigo = vi.fn();
        await montar(props({ aoIrAoCodigo }));
        expect(screen.getByRole('button', { name: 'Ir direto ao código' })).toBeInTheDocument();
        await userEvent.setup().click(screen.getByRole('button', { name: 'Ir direto ao código' }));
        expect(aoIrAoCodigo).toHaveBeenCalled();
    });
});
