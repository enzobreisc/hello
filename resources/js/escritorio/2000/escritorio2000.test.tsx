import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MensagemDeTarefa } from '../../canais/tipos';
import type { TarefaDoJogo } from '../../tipos';
import Escritorio from '../Escritorio';
import type { JogoDoEscritorio, MesaDoEscritorio, PropsDoEscritorio } from '../Escritorio';
import { vizinhoNaDirecao } from '../motor/teclado';
import { carregarEscritorio, temEscritorio } from '../registro';
import type { EscritorioDoServidor } from '../tipos';
import { Cenario2000, cenarioDe, Dev2000 } from './Arte2000';
import { nomeNoCracha, tamanhoDoNomeNoCracha } from './cracha';
import { Cenario1985, Dev1985 } from '../1985/Arte1985';
import conteudoJson from '../../../../docs/escritorios/2000.json';
import php3 from '../../../../docs/mensagens/php-3.json';
import php5 from '../../../../docs/mensagens/php-5.json';
import cenaSvg from '../../../../docs/v2/telas/2000/cena.svg?raw';
import portaHtml from '../../../../docs/v2/telas/2000/desktop-porta.html?raw';

const conteudo = { ...conteudoJson, passeio_tarefas: ['php-3'] } as unknown as EscritorioDoServidor;
const doRemetente = (l: unknown) => (l as MensagemDeTarefa[]).filter((m) => m.de.id !== 'voce');

const tarefas = [1, 2, 3, 4, 5].map((n) => ({ id: `php-${n}`, nome: `Tarefa ${n}` })) as unknown as TarefaDoJogo[];

function jogoDe(feitas: number): JogoDoEscritorio {
    return {
        tarefa: tarefas[Math.min(feitas, 4)],
        indice: Math.min(feitas, 4),
        totalDeTarefas: 5,
        etapaAtual: 1,
        progressoDe: (id: string) => ({ concluida: Number(id.slice(4)) <= feitas, etapas: 0, dicas: { liberadas: [], total: 3, proxima: null, tentativas: 0, gasto: 0 } }),
        resposta: null,
        modo: 'normal',
        dificuldade: null,
    } as unknown as JogoDoEscritorio;
}

function mesaDe(extra: Partial<MesaDoEscritorio> = {}): MesaDoEscritorio {
    return { daTarefa: doRemetente(php3), lidas: new Set<string>(), abrirMesa: vi.fn(), aberta: false, naoLidas: 3, temMesa: true, ...extra } as MesaDoEscritorio;
}

function props(extra: Partial<PropsDoEscritorio> = {}): PropsDoEscritorio {
    return { conteudo, fase: { numero: 3, tarefas }, jogo: jogoDe(2), mesa: mesaDe(), arquivo: 'hello.php', logado: true, destinoDaPorta: '2005', aoIrAoCodigo: vi.fn(), aoAtravessar: vi.fn(), ...extra } as PropsDoEscritorio;
}

async function montar(p: PropsDoEscritorio = props()) {
    const r = render(<Escritorio {...p} />);
    await screen.findByRole('group', { name: /Agência de Sites, 2000/ });
    return { ...r, p };
}

const objeto = (id: string) => document.querySelector<HTMLButtonElement>(`.esc-obj[data-objeto="${id}"]`)!;
const textosDe = (svg: string) => [...svg.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).filter(Boolean);
const cenaDaPorta = portaHtml.match(/<svg[^>]*viewBox="0 0 1280 800"[\s\S]*?<\/svg>/)![0];

beforeEach(() => {
    window.localStorage.clear();
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe('o registro e o pacote de 2000', () => {
    it('2000 tem escritório e traz a pílula e a variante do cenário pelo progresso', async () => {
        expect(temEscritorio(2000)).toBe(true);
        const pacote = await carregarEscritorio(2000)!;
        expect(pacote.pilula).toBe('2000 · PHP');
        expect(pacote.epocaDoCenario(0, false)).toBe('jan');
        expect(pacote.epocaDoCenario(1, false)).toBe('jan');
        expect(pacote.epocaDoCenario(2, false)).toBe('mar');
        expect(pacote.epocaDoCenario(5, false)).toBe('mar');
        expect(pacote.epocaDoCenario(5, true)).toBe('dez');
        expect(cenarioDe(3)).toBe('mar');
        // O dev só levanta da cadeira quando a porta abre (a tela aprovada desktop-porta.html).
        expect(pacote.varianteDoDev?.(5, false)).toBe('sentado');
        expect(pacote.varianteDoDev?.(5, true)).toBe('de-pe');
    });
});

describe('a arte de 2000', () => {
    const desenhar = (e: 'jan' | 'mar' | 'dez', feitas = 2) =>
        render(
            <svg>
                <Cenario2000 epoca={e} feitas={feitas} jogador="Ana" />
                <Dev2000 variante={e === 'dez' ? 'de-pe' : undefined} />
            </svg>,
        );

    it('cada estado cabe no orçamento de nós da cena, e não pesa mais que o de 1985', () => {
        const nos = (e: 'jan' | 'mar' | 'dez') => {
            const { container, unmount } = desenhar(e);
            const n = container.querySelectorAll('*').length;
            unmount();
            return n;
        };
        const de1985 = (() => {
            const { container, unmount } = render(
                <svg>
                    <Cenario1985 epoca="mar" feitas={2} />
                    <Dev1985 />
                </svg>,
            );
            const n = container.querySelectorAll('*').length;
            unmount();
            return n;
        })();
        for (const e of ['jan', 'mar', 'dez'] as const) {
            expect(nos(e)).toBeGreaterThan(100);
            expect(nos(e)).toBeLessThan(600);
            expect(nos(e)).toBeLessThanOrEqual(de1985 + 20);
        }
    });

    it('o desenho é decorativo: sem ids de objeto, sem texto de interface e com o contador da porta', () => {
        const { container } = desenhar('mar', 3);
        expect(container.querySelector('[id^="obj-"]')).toBeNull();
        expect(container.textContent).toContain('3/5');
        expect(container.textContent).toContain('TRANCADA');
    });

    it('março é a arte aprovada: os textos da cena são os de cena.svg (menos o dev, que o motor move)', () => {
        const { container } = desenhar('mar');
        const desenhados = [...container.querySelectorAll('text')].map((t) => t.textContent).filter(Boolean);
        expect(desenhados.sort()).toEqual(textosDe(cenaSvg).sort());
    });

    it('dezembro é a arte da porta aberta: endereço no calendário, crachá na mesa e "→ 2005" na porta', () => {
        const { container } = desenhar('dez', 5);
        const desenhados = [...container.querySelectorAll('text')].map((t) => t.textContent).filter(Boolean);
        expect(desenhados.sort()).toEqual(textosDe(cenaDaPorta).sort());
        expect(container.textContent).toContain('rodovalho.example');
        expect(container.textContent).toContain('AGÊNCIA');
        expect(container.textContent).toContain('→ 2005');
        expect(container.textContent).not.toContain('TRANCADA');
    });

    it('o crachá escreve o nome do jogador errado de propósito, e o nome nunca vira marcação', () => {
        expect(nomeNoCracha('Ana')).toBe('ANNA');
        expect(nomeNoCracha('  beto silva ')).toBe('BETTO');
        expect(nomeNoCracha('Léa')).toBe('LÉAA');
        expect(nomeNoCracha('')).toBe('DEVV');
        expect(nomeNoCracha(undefined)).toBe('DEVV');
        expect(nomeNoCracha('Maximiliano')).toHaveLength(10);
        expect(tamanhoDoNomeNoCracha('ANNA')).toBe(17);
        expect(tamanhoDoNomeNoCracha('MAXIMILIANO')).toBeLessThan(17);

        const hostil = '<img src=x onerror=alert(1)>';
        expect(nomeNoCracha(hostil)).toMatch(/^[\p{L}]+$/u);
        const { container } = render(
            <svg>
                <Cenario2000 epoca="dez" feitas={5} jogador={hostil} />
            </svg>,
        );
        expect(container.querySelector('img, script, [onerror]')).toBeNull();
        expect(container.textContent).not.toContain('<');
        expect(container.textContent).toContain(nomeNoCracha(hostil));
    });

    it('com a porta aberta o dev está de pé e a cadeira da mesa fica vazia; antes, ele está sentado e sem a cadeira vazia', () => {
        const pernas = (c: HTMLElement) => c.querySelectorAll('rect[width="78"][height="130"]').length;
        const cadeiraVazia = (c: HTMLElement) => c.querySelector('rect[x="906"][y="690"][width="68"][height="96"]');
        const sentado = render(
            <svg>
                <Cenario2000 epoca="mar" feitas={4} />
                <Dev2000 variante="sentado" />
            </svg>,
        );
        expect(pernas(sentado.container)).toBe(0);
        expect(cadeiraVazia(sentado.container)).toBeNull();
        sentado.unmount();
        const dePe = desenhar('dez', 5);
        expect(pernas(dePe.container)).toBe(2);
        expect(cadeiraVazia(dePe.container)).not.toBeNull();
    });

    it('janeiro é março com o cronograma menos pintado: não tem crachá, nem endereço, nem a porta aberta', () => {
        const larguraDaBarra = (container: HTMLElement) => Number(container.querySelector('path[d^="M70 132h"], rect[x="70"][y="132"]')?.getAttribute('d')?.match(/^M70 132h(\d+)/)?.[1] ?? container.querySelector('rect[x="70"][y="132"]')?.getAttribute('width'));
        const mar = desenhar('mar', 0);
        const deMarco = larguraDaBarra(mar.container);
        mar.unmount();
        const { container } = desenhar('jan', 0);
        expect(deMarco).toBe(40);
        expect(larguraDaBarra(container)).toBeLessThan(deMarco);
        expect(container.textContent).not.toContain('AGÊNCIA');
        expect(container.textContent).not.toContain('rodovalho.example');
        expect(container.textContent).toContain('0/5');
    });

    it('a luz do corredor e os disquetes só mudam no 5/5', () => {
        const luz = (e: 'jan' | 'mar' | 'dez') => {
            const { container, unmount } = desenhar(e);
            const tem = [...container.querySelectorAll('path')].some((p) => p.getAttribute('fill') === '#D9AE63');
            unmount();
            return tem;
        };
        expect(luz('jan')).toBe(false);
        expect(luz('mar')).toBe(false);
        expect(luz('dez')).toBe(true);
    });

    it('o dev é um grupo só, sem id de objeto nem cadeira vazia', () => {
        const { container } = render(
            <svg>
                <Dev2000 />
            </svg>,
        );
        expect(container.querySelector('[id^="obj-"]')).toBeNull();
        expect(container.querySelectorAll('clipPath')).toHaveLength(1);
    });
});

describe('o escritório de 2000 ligado às mensagens da fase de PHP', () => {
    it('com a porta aberta o crachá leva o nome do jogador e o dev está de pé, ao lado da cadeira vazia', async () => {
        const fechamento = conteudo.porta.fechamento;
        await montar(props({ jogo: jogoDe(5), mesa: mesaDe({ daTarefa: [], lidas: new Set([fechamento]), nome: 'Ana' }) }));
        const arte = document.querySelector('svg.esc-arte')!;
        expect(arte.textContent).toContain('ANNA');
        expect(arte.querySelectorAll('.esc-dev rect[width="78"][height="130"]')).toHaveLength(2);
        expect(arte.querySelector('rect[x="906"][y="690"][width="68"][height="96"]')).not.toBeNull();
        cleanup();

        await montar(props({ jogo: jogoDe(2) }));
        expect(document.querySelectorAll('svg.esc-arte .esc-dev rect[width="78"][height="130"]')).toHaveLength(0);
    });

    it('mostra os 14 pontos (o crachá só com a porta aberta) e a lista tem os mesmos ids da cena', async () => {
        await montar();
        const ids = [...document.querySelectorAll('.esc-obj')].map((b) => b.getAttribute('data-objeto'));
        expect(ids).toHaveLength(15 - 1);
        expect(ids).toContain('obj-passeio');
        expect(ids).not.toContain('obj-cracha');
    });

    it('o Hello só se oferece nas tarefas com Passeio', async () => {
        await montar(props({ jogo: jogoDe(3), mesa: mesaDe({ daTarefa: [] }) }));
        expect(objeto('obj-passeio')).toBeNull();
    });

    it('as teclas 2, 3 e 4 abrem a primeira mensagem não lida do Carteiro, do Psiu e do modem', async () => {
        const mensagens = [...doRemetente(php3), ...doRemetente(php5).filter((m) => m.canal === 'irc')];
        const p = props({ mesa: mesaDe({ daTarefa: mensagens }) });
        await montar(p);
        const primeira = (canal: string) => mensagens.find((m) => m.canal === canal)!.id;

        fireEvent.keyDown(window, { key: '3' });
        expect(p.mesa.abrirMesa).toHaveBeenLastCalledWith(primeira('mensageiro'));
        expect(screen.getByRole('status')).toHaveTextContent('Você está na mesa da Kelly, no Psiu.');

        fireEvent.keyDown(window, { key: '2' });
        expect(p.mesa.abrirMesa).toHaveBeenLastCalledWith(primeira('email'));
        expect(screen.getByRole('status')).toHaveTextContent('Você está no PC da recepção, com o Carteiro.');

        fireEvent.keyDown(window, { key: '4' });
        expect(p.mesa.abrirMesa).toHaveBeenLastCalledWith(primeira('irc'));
    });

    it('cada remetente de php-3 chega ao objeto do canal dele, e o Rubão só como voz do modem', async () => {
        const marcado = (id: string) => within(objeto(id)).queryByText('novo') !== null;
        // php-3: a demanda é da Kelly no Psiu; na etapa 2 o Tico escreve no Carteiro e na 3 o Rubão grita no modem.
        await montar(props({ mesa: mesaDe({ daTarefa: doRemetente(php3).filter((m) => m.id === 'php-3-demanda') }) }));
        expect(marcado('obj-psiu')).toBe(true);
        expect(marcado('obj-carteiro')).toBe(false);
        expect(marcado('obj-modem')).toBe(false);
        cleanup();
        await montar(props({ mesa: mesaDe({ daTarefa: doRemetente(php3).filter((m) => m.etapa === 2 || m.etapa === 3) }) }));
        expect(marcado('obj-carteiro')).toBe(true);
        expect(marcado('obj-modem')).toBe(true);
        expect(marcado('obj-psiu')).toBe(false);
    });

    it('Kelly e Tico abrem o Psiu (o `abre` do JSON, não o Carteiro, que vem primeiro) quando há mensagem nova; sem novidade, falam o bordão', async () => {
        const p = props();
        await montar(p);
        // Em php-3 a demanda é da Kelly no Psiu: ela e o Tico abrem essa conversa, e não o e-mail do Tico (php-3-e2).
        fireEvent.click(objeto('obj-kelly'));
        expect(p.mesa.abrirMesa).toHaveBeenLastCalledWith('php-3-demanda');
        fireEvent.click(objeto('obj-tico'));
        expect(p.mesa.abrirMesa).toHaveBeenLastCalledWith('php-3-demanda');
        cleanup();

        const lidas = new Set(doRemetente(php3).filter((m) => m.canal === 'mensageiro').map((m) => m.id));
        const q = props({ mesa: mesaDe({ lidas }) });
        await montar(q);
        fireEvent.click(objeto('obj-kelly'));
        const legenda = () => within(document.querySelector<HTMLElement>('.esc-legenda')!);
        expect(legenda().getByText('Kelly')).toBeInTheDocument();
        expect(legenda().getByText('É pra ontem. Já começou?')).toBeInTheDocument();
        fireEvent.click(objeto('obj-tico'));
        expect(legenda().getByText('Fica melhor com animação. Mas ainda não tem nada pra eu testar.')).toBeInTheDocument();

        // O Rubão só escreve no modem: a conversa dele abre pelo objeto do modem, com a mensagem de php-3 (etapa 3).
        fireEvent.click(objeto('obj-rubao'));
        expect(q.mesa.abrirMesa).toHaveBeenLastCalledWith('php-3-e3');
    });

    it('o telefone, o fax e a pizza são segredos, cada um com as suas falas; a conversa não abre', async () => {
        const p = props();
        await montar(p);
        for (const id of ['obj-telefone', 'obj-fax', 'obj-pizza']) {
            const proprias = conteudo.objetos.find((o) => o.id === id)!.falas!;
            expect(proprias.length).toBeGreaterThanOrEqual(2);
            fireEvent.click(objeto(id));
            await waitFor(() => expect(proprias.some((f) => screen.getByRole('status').textContent?.endsWith(f))).toBe(true));
        }
        expect(p.mesa.abrirMesa).not.toHaveBeenCalled();
    });

    it('a estante abre o guia de PHP e o quadro diz as tarefas feitas', async () => {
        await montar();
        fireEvent.click(objeto('obj-quadro'));
        expect(within(document.querySelector<HTMLElement>('.esc-legenda')!).getByText('2 de 5 tarefas feitas. Faltam 3.')).toBeInTheDocument();
        expect(objeto('obj-estante')).toHaveAccessibleName(/Apostila de PHP/);
    });

    it('porta: trancada com 2/5, trancada sem o fechamento lido e aberta com o crachá depois do e-mail da Kelly', async () => {
        const p = props();
        await montar(p);
        fireEvent.click(objeto('obj-porta'));
        expect(within(document.querySelector<HTMLElement>('.esc-legenda')!).getByText(/Porta da casa trancada\. Faltam tarefas para o expediente acabar\. 2\/5\./)).toBeInTheDocument();
        cleanup();

        const q = props({ jogo: jogoDe(5), mesa: mesaDe({ daTarefa: doRemetente(php5), lidas: new Set() }) });
        await montar(q);
        fireEvent.click(objeto('obj-porta'));
        expect(within(document.querySelector<HTMLElement>('.esc-legenda')!).getByText(/Falta abrir o Carteiro/)).toBeInTheDocument();
        expect(q.aoAtravessar).not.toHaveBeenCalled();
        cleanup();

        const r = props({ jogo: jogoDe(5), mesa: mesaDe({ daTarefa: doRemetente(php5), lidas: new Set(['php-5-fim']) }) });
        await montar(r);
        expect(objeto('obj-cracha')).not.toBeNull();
        fireEvent.click(objeto('obj-porta'));
        expect(r.aoAtravessar).toHaveBeenCalled();
        expect(screen.getByRole('button', { name: /Atravessar a porta → 2005/ })).toBeInTheDocument();
    });

    it('o texto de NPC e de segredo é dado: nenhum traz marcação', () => {
        const textos = JSON.stringify([conteudo.npcs, conteudo.segredo, conteudo.lembranca, conteudo.porta]);
        expect(textos).not.toMatch(/[<>]/);
    });
});

describe('o teclado em 2000', () => {
    const alcancaveis = (objetos: EscritorioDoServidor['objetos'], de: string) => {
        const vistos = new Set<string>([de]);
        const fila = [de];
        while (fila.length) {
            const atual = fila.shift()!;
            for (const d of ['esquerda', 'direita', 'cima', 'baixo'] as const) {
                const v = vizinhoNaDirecao(objetos, atual, d);
                if (v && !vistos.has(v.id)) {
                    vistos.add(v.id);
                    fila.push(v.id);
                }
            }
        }
        return [...vistos].sort();
    };

    it('de qualquer objeto dá para chegar a todos os outros só com as setas, com e sem o crachá', () => {
        const todos = conteudo.objetos;
        const semCracha = todos.filter((o) => o.id !== 'obj-cracha');
        for (const objetos of [todos, semCracha]) {
            for (const partida of objetos) expect(alcancaveis(objetos, partida.id)).toEqual(objetos.map((o) => o.id).sort());
        }
    });

    it('as teclas 1 a 9 vão cada uma a um objeto diferente e o número dos pontos não repete', () => {
        const atalhos = conteudo.objetos.filter((o) => o.atalho).map((o) => o.atalho);
        expect(new Set(atalhos).size).toBe(atalhos.length);
        expect(atalhos.sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    });
});

