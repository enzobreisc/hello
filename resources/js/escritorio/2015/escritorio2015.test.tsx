import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MensagemDeTarefa } from '../../canais/tipos';
import type { TarefaDoJogo } from '../../tipos';
import Escritorio from '../Escritorio';
import type { JogoDoEscritorio, MesaDoEscritorio, PropsDoEscritorio } from '../Escritorio';
import { vizinhoNaDirecao } from '../motor/teclado';
import type { Direcao } from '../motor/teclado';
import { carregarEscritorio, temEscritorio } from '../registro';
import type { EscritorioDoServidor } from '../tipos';
import { cenarioDe, Cenario2015, Dev2015 } from './Arte2015';
import conteudoJson from '../../../../docs/escritorios/2015.json';
import js1 from '../../../../docs/mensagens/js-1.json';
import js5 from '../../../../docs/mensagens/js-5.json';

const conteudo = { ...conteudoJson, passeio_tarefas: ['js-1'] } as unknown as EscritorioDoServidor;
const doRemetente = (l: unknown) => (l as MensagemDeTarefa[]).filter((m) => m.de.id !== 'voce');
const tarefas = [1, 2, 3, 4, 5].map((n) => ({ id: `js-${n}`, nome: `Tarefa ${n}` })) as unknown as TarefaDoJogo[];

function jogoDe(feitas: number): JogoDoEscritorio {
    return {
        tarefa: tarefas[Math.min(feitas, 4)],
        indice: Math.min(feitas, 4),
        totalDeTarefas: 5,
        etapaAtual: 1,
        progressoDe: (id: string) => ({ concluida: Number(id.slice(3)) <= feitas, etapas: 0, dicas: { liberadas: [], total: 3, proxima: null, tentativas: 0, gasto: 0 } }),
        resposta: null,
        modo: 'normal',
        dificuldade: null,
    } as unknown as JogoDoEscritorio;
}

function mesaDe(extra: Partial<MesaDoEscritorio> = {}): MesaDoEscritorio {
    return { daTarefa: doRemetente(js1), lidas: new Set<string>(), abrirMesa: vi.fn(), aberta: false, naoLidas: 3, temMesa: true, ...extra } as MesaDoEscritorio;
}

function props(extra: Partial<PropsDoEscritorio> = {}): PropsDoEscritorio {
    return { conteudo, fase: { numero: 5, tarefas }, jogo: jogoDe(0), mesa: mesaDe(), arquivo: 'hello.js', logado: true, destinoDaPorta: '2026', aoIrAoCodigo: vi.fn(), aoAtravessar: vi.fn(), aoAbrirPasseio: vi.fn(), ...extra } as PropsDoEscritorio;
}

const objeto = (id: string) => document.querySelector<HTMLButtonElement>(`.esc-obj[data-objeto="${id}"]`)!;

beforeEach(() => {
    window.localStorage.clear();
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
});
afterEach(cleanup);

/** O cenário desenhado dentro de um <svg>, para contar nós e ler o texto da arte. */
function desenhar(epoca: 'jan' | 'mar' | 'dez', feitas: number) {
    return render(
        <svg>
            <Cenario2015 epoca={epoca} feitas={feitas} />
            <Dev2015 />
        </svg>,
    );
}

describe('o pacote de 2015', () => {
    it('está no registro, traz a pílula e escolhe a variante do cenário pelo progresso', async () => {
        expect(temEscritorio(2015)).toBe(true);
        const pacote = await carregarEscritorio(2015)!;
        expect(pacote.pilula).toBe('2015 · JavaScript');
        expect(pacote.epocaDoCenario(0, false)).toBe('jan');
        expect(pacote.epocaDoCenario(1, false)).toBe('jan');
        expect(pacote.epocaDoCenario(2, false)).toBe('mar');
        expect(pacote.epocaDoCenario(5, false)).toBe('mar');
        expect(pacote.epocaDoCenario(5, true)).toBe('dez');
        expect(cenarioDe(0)).toBe('jan');
        expect(cenarioDe(5)).toBe('dez');
    });
});

describe('a arte de 2015', () => {
    it('cada estado fica dentro do orçamento de nós (teto do plano: 600, o de 1985 é cerca de 530)', () => {
        for (const [epoca, feitas] of [['jan', 0], ['jan', 1], ['mar', 2], ['mar', 4], ['mar', 5], ['dez', 5]] as const) {
            const { container, unmount } = desenhar(epoca, feitas);
            const nos = container.querySelectorAll('*').length;
            unmount();
            expect(nos, `${epoca} ${feitas}/5`).toBeLessThan(450);
            expect(nos, `${epoca} ${feitas}/5`).toBeGreaterThan(200);
        }
    });

    it('não desenha nome de pessoa: o nome do NPC é a pílula do motor, não um segundo rótulo na arte', () => {
        const { container } = desenhar('mar', 2);
        const textos = [...container.querySelectorAll('text')].map((t) => t.textContent);
        for (const nome of ['Bia', 'Leo', 'Carol']) expect(textos).not.toContain(nome);
    });

    it('o quadro de cartões anda com as tarefas: A FAZER, FAZENDO e FEITO', () => {
        const colunas = (feitas: number) => {
            const { container, unmount } = desenhar('mar', feitas);
            const quadro = [...container.querySelectorAll('text')].map((t) => t.textContent ?? '');
            unmount();
            return quadro.join('|');
        };
        // Nenhuma feita: js-1 em FAZENDO, as outras quatro em A FAZER, sem cartão de café.
        const zero = colunas(0);
        expect(zero).toContain('js-2 Limite|js-3 API|js-4 Estado|js-5 Busca');
        expect(zero).not.toContain('comprar café');
        // O estado aprovado nas telas: 2 feitas, js-3 em curso, "comprar café" na fila.
        const dois = colunas(2);
        expect(dois).toContain('js-4 Estado|js-5 Busca|comprar café');
        expect(dois).toContain('js-3|API paginada');
        expect(dois).toContain('js-1 Debounce|js-2 Limite');
        // Tudo feito: os cinco em FEITO, nada em curso.
        const cinco = colunas(5);
        expect(cinco).toContain('nada a fazer');
        expect(cinco).toContain('ninguém fazendo');
        for (const id of ['js-1', 'js-2', 'js-3', 'js-4', 'js-5']) expect(cinco).toContain(id);
        expect(cinco).not.toContain('comprar café');
    });

    it('o painel e a etiqueta da porta mostram as tarefas feitas', () => {
        for (const feitas of [0, 3, 5]) {
            const { container, unmount } = desenhar('mar', feitas);
            expect(container.textContent).toContain(`${feitas}/5`);
            // Cinco quadradinhos no painel; os cheios (amarelo) são as feitas.
            const cheios = [...container.querySelectorAll('rect')].filter((r) => r.getAttribute('width') === '22' && r.getAttribute('fill') === '#FFD84A');
            expect(cheios).toHaveLength(feitas);
            unmount();
        }
    });

    it('a porta só aparece aberta, e o adesivo só ganha a estrela, na variante de dezembro', () => {
        const estrela = (c: HTMLElement) => [...c.querySelectorAll('path')].some((p) => p.getAttribute('d')?.startsWith('M1034 650'));
        const aberta = (c: HTMLElement) => [...c.querySelectorAll('path')].some((p) => p.getAttribute('d') === 'M1148 304L1196 322V600H1148z');
        const fechada = desenhar('mar', 5);
        expect(estrela(fechada.container)).toBe(false);
        expect(aberta(fechada.container)).toBe(false);
        fechada.unmount();
        const dezembro = desenhar('dez', 5);
        expect(estrela(dezembro.container)).toBe(true);
        expect(aberta(dezembro.container)).toBe(true);
    });
});

describe('o grafo e os objetos de 2015', () => {
    const { objetos, waypoints, ligacoes, cena } = conteudo;

    it('todo objeto para num waypoint que existe, e o dev começa num waypoint', () => {
        const ids = new Set(waypoints.map((w) => w.id));
        for (const o of objetos) expect(ids.has(o.para), o.id).toBe(true);
        expect(ids.has(conteudo.dev.inicio)).toBe(true);
        expect(ligacoes).toHaveLength(waypoints.length - 1);
    });

    it('as áreas ficam dentro da cena e a âncora do dev é o ponto de partida', () => {
        for (const o of objetos) {
            expect(o.area.x + o.area.w, o.id).toBeLessThanOrEqual(cena.largura);
            expect(o.area.y + o.area.h, o.id).toBeLessThanOrEqual(cena.altura);
            // Toque de verdade: nenhum alvo menor que 44 px na cena de 1280 (a cena só encolhe a 390 px, e a lista cobre o resto).
            expect(Math.min(o.area.w, o.area.h), o.id).toBeGreaterThanOrEqual(44);
        }
        const inicio = waypoints.find((w) => w.id === conteudo.dev.inicio)!;
        expect([inicio.x, inicio.y]).toEqual(conteudo.dev.ancora);
    });

    it('todo objeto é alcançável só pelas setas, a partir de qualquer um', () => {
        const direcoes: Direcao[] = ['esquerda', 'direita', 'cima', 'baixo'];
        for (const ponto of objetos) {
            const vistos = new Set([ponto.id]);
            const fila = [ponto.id];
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
            expect([...vistos].sort(), `a partir de ${ponto.id}`).toEqual(objetos.map((o) => o.id).sort());
        }
    });

    it('os atalhos 1 a 9 são os nove primeiros pontos do plano, e a porta é o 9', () => {
        const porAtalho = Object.fromEntries(objetos.filter((o) => o.atalho).map((o) => [o.atalho, o.id]));
        expect(porAtalho).toEqual({ 1: 'obj-notebook', 2: 'obj-quadro', 3: 'obj-chat', 4: 'obj-celular', 5: 'obj-email', 6: 'obj-mapa', 7: 'obj-estante', 8: 'obj-painel', 9: 'obj-porta' });
    });
});

describe('a cena de 2015 montada pelo motor', () => {
    async function montar(p: PropsDoEscritorio = props()) {
        const r = render(<Escritorio {...p} />);
        await screen.findByRole('group', { name: /Coworking da Mão na Roda, 2015/ });
        return { ...r, p };
    }

    it('monta o grupo da cena com o nome da época e os 15 pontos (a lembrança só aparece com a fase fechada)', async () => {
        await montar(props({ jogo: jogoDe(0) }));
        expect(screen.getByRole('group', { name: 'Coworking da Mão na Roda, 2015, 0 de 5 tarefas' })).toBeInTheDocument();
        expect(screen.getByText('2015 · JavaScript')).toBeInTheDocument();
        expect(document.querySelectorAll('.esc-obj')).toHaveLength(15);
        expect(objeto('obj-adesivo')).toBeNull();
    });

    it('o quadro branco abre o cartão da Bia que o jogo já tem (canal quadro)', async () => {
        const p = props();
        await montar(p);
        const doQuadro = doRemetente(js1).find((m) => m.canal === 'quadro' && m.de.id === 'bia')!;
        fireEvent.keyDown(window, { key: '2' });
        expect(p.mesa.abrirMesa).toHaveBeenCalledWith(doQuadro.id);
        expect(screen.getByRole('status')).toHaveTextContent('Você está no quadro branco.');
    });

    it('o chat abre a conversa do chat, o celular a da Carol e o e-mail a do Seu Armando', async () => {
        for (const [tecla, canal, de] of [['3', 'chat', ['bia', 'leo', 'hello']], ['4', 'celular', ['carol']], ['5', 'email', ['armando', 'carol']]] as const) {
            const p = props();
            await montar(p);
            const esperadas = doRemetente(js1).filter((m) => m.canal === canal && (de as readonly string[]).includes(m.de.id));
            expect(esperadas.length, canal).toBeGreaterThan(0);
            fireEvent.keyDown(window, { key: tecla });
            const aberta = (p.mesa.abrirMesa as ReturnType<typeof vi.fn>).mock.calls[0][0];
            expect(esperadas.map((m) => m.id), canal).toContain(aberta);
            cleanup();
        }
    });

    it('o Seu Armando só fala quando não há e-mail novo: bordão ou reação ao resultado', async () => {
        const p = props({ mesa: mesaDe({ lidas: new Set(doRemetente(js1).map((m) => m.id)) }) });
        await montar(p);
        fireEvent.click(objeto('obj-armando'));
        expect(p.mesa.abrirMesa).not.toHaveBeenCalled();
        expect(screen.getByRole('status')).toHaveTextContent(conteudo.npcs.find((n) => n.id === 'armando')!.reacoes.nenhuma);
    });

    it('Bia, Leo e Carol falam o bordão: a fala não é pista', async () => {
        const p = props({ mesa: mesaDe({ lidas: new Set(doRemetente(js1).map((m) => m.id)) }) });
        await montar(p);
        for (const [id, fala] of [['obj-bia', 'Ainda sem nada rodando'], ['obj-leo', 'framework novo'], ['obj-carol', 'É só um botão']]) {
            fireEvent.click(objeto(id));
            expect(screen.getByRole('status')).toHaveTextContent(fala);
        }
    });

    it('a porta fica trancada com o contador, e só abre com 5/5 e o fechamento lido', async () => {
        const trancada = props({ jogo: jogoDe(2) });
        await montar(trancada);
        expect(objeto('obj-porta').getAttribute('aria-label')).toContain('Trancada, 2/5');
        fireEvent.click(objeto('obj-porta'));
        expect(trancada.aoAtravessar).not.toHaveBeenCalled();
        expect(screen.getByRole('status')).toHaveTextContent('Ciclo de entrega incompleto. Faltam tarefas para a porta abrir. 2/5.');
        cleanup();

        const semFechamento = props({ jogo: jogoDe(5), mesa: mesaDe({ daTarefa: doRemetente(js5) }) });
        await montar(semFechamento);
        fireEvent.click(objeto('obj-porta'));
        expect(semFechamento.aoAtravessar).not.toHaveBeenCalled();
        expect(screen.getByRole('status')).toHaveTextContent(conteudo.porta.sem_fechamento);
        cleanup();

        const aberta = props({ jogo: jogoDe(5), mesa: mesaDe({ daTarefa: doRemetente(js5), lidas: new Set(['js-5-fim']) }) });
        await montar(aberta);
        expect(objeto('obj-porta').getAttribute('aria-label')).toContain('Aberta');
        fireEvent.click(objeto('obj-porta'));
        expect(aberta.aoAtravessar).toHaveBeenCalledTimes(1);
        // Com a porta aberta o adesivo aparece e mostra os dois lados.
        expect(objeto('obj-adesivo')).not.toBeNull();
    });

    it('o mapa e a máquina de café são segredos: um texto curto, sem abrir mesa', async () => {
        const p = props();
        await montar(p);
        fireEvent.click(objeto('obj-mapa'));
        expect(screen.getByRole('status').textContent).toMatch(/Mapa do bairro|Máquina de café/);
        fireEvent.click(objeto('obj-cafe'));
        expect(screen.getByRole('status').textContent).toMatch(/Mapa do bairro|Máquina de café/);
        expect(p.mesa.abrirMesa).not.toHaveBeenCalled();
    });

    it('o Hello no canto do notebook oferece o Passeio só nas tarefas que o têm', async () => {
        await montar(props({ jogo: jogoDe(0) }));
        expect(objeto('obj-passeio')).not.toBeNull();
        cleanup();
        // js-2 não está na trilha do Passeio deste teste: o objeto some.
        await montar(props({ jogo: jogoDe(1) }));
        expect(objeto('obj-passeio')).toBeNull();
    });

    it('o notebook leva ao código, e "Ir direto ao código" está sempre à mão', async () => {
        const p = props();
        await montar(p);
        fireEvent.keyDown(window, { key: '1' });
        // Com movimento reduzido o dev chega na hora.
        expect(p.aoIrAoCodigo).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('button', { name: 'Ir direto ao código' })).toBeInTheDocument();
    });
});
