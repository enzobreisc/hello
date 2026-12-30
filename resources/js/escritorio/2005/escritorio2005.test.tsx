import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { router } from '@inertiajs/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MensagemDeTarefa } from '../../canais/tipos';
import Fase from '../../paginas/Fase';
import type { FaseDoJogo, ProgressoDoJogador, TarefaDoJogo } from '../../tipos';
import { caminhoMaisCurto, construirGrafo } from '../motor/grafo';
import { mensagemParaAbrir, objetosVisiveis } from '../motor/estado';
import { vizinhoNaDirecao } from '../motor/teclado';
import type { EscritorioDoServidor } from '../tipos';
import { carregarEscritorio } from '../registro';
import { cenarioDe, Cenario2005, Dev2005 } from './Arte2005';
import conteudoJson from '../../../../docs/escritorios/2005.json';
import cena from '../../../../docs/v2/telas/2005/cena.svg?raw';

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    Link: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
        <a href={href} className={className}>
            {children}
        </a>
    ),
    router: { post: vi.fn(), visit: vi.fn() },
    usePage: () => ({ props: { jogador: { id: 1, nome: null, visitante: true } } }),
}));

const mensagens = import.meta.glob<MensagemDeTarefa[]>('../../../../docs/mensagens/sql-*.json', { import: 'default', eager: true });
const todas = Object.values(mensagens).flat();
const conteudo = { ...conteudoJson, passeio_tarefas: ['sql-1'] } as unknown as EscritorioDoServidor;
const nos = (epoca: 'jan' | 'mar' | 'dez', feitas: number) => {
    const { container, unmount } = render(
        <svg>
            <Cenario2005 epoca={epoca} feitas={feitas} />
            <Dev2005 />
        </svg>,
    );
    const texto = container.textContent ?? '';
    const n = container.querySelectorAll('*').length;
    unmount();
    return { n, texto };
};

describe('o pacote de 2005', () => {
    it('traz a pílula e escolhe a variante do cenário pelo progresso e pela porta', async () => {
        const pacote = await carregarEscritorio(2005)!;
        expect(pacote.pilula).toBe('2005 · SQL');
        expect(pacote.epocaDoCenario(0, false)).toBe('jan');
        expect(pacote.epocaDoCenario(1, false)).toBe('jan');
        expect(pacote.epocaDoCenario(2, false)).toBe('mar');
        expect(pacote.epocaDoCenario(4, false)).toBe('mar');
        // Com 5/5 e o e-mail de fechamento ainda por ler, o cenário continua o de junho.
        expect(pacote.epocaDoCenario(5, false)).toBe('mar');
        expect(pacote.epocaDoCenario(5, true)).toBe('dez');
        expect(cenarioDe(5)).toBe('dez');
    });
});

describe('a cena de 2005', () => {
    it('cada estado fica abaixo do teto de 600 nós de DOM (o mesmo do 1985)', () => {
        for (const e of ['jan', 'mar', 'dez'] as const) {
            const { n } = nos(e, 2);
            expect(n).toBeLessThan(600);
            expect(n).toBeGreaterThan(100);
        }
    });

    it('a etiqueta do kit vai de 1 un. para 0 un. depois da quarta tarefa, e nunca fica negativa', () => {
        for (const feitas of [0, 1, 2, 3]) expect(nos('mar', feitas).texto).toContain('KIT JANTAR: 1 un.');
        for (const feitas of [4, 5]) expect(nos('mar', feitas).texto).toContain('KIT JANTAR: 0 un.');
        for (let feitas = 0; feitas <= 5; feitas++) expect(nos('mar', feitas).texto).not.toMatch(/KIT JANTAR: -/);
    });

    it('a porta mostra as tarefas feitas e, com a porta aberta, o boleto entra e as caixas saem', () => {
        expect(nos('mar', 3).texto).toContain('3/5');
        const dez = nos('dez', 5).texto;
        expect(dez).toContain('pago');
        expect(dez).not.toContain('/5');
        expect(nos('mar', 5).texto).toContain('PANELAS');
        expect(dez).not.toContain('PANELAS');
    });

    it('o calendário muda de folha: maio no começo, junho depois', () => {
        expect(nos('jan', 0).texto).toContain('MAI 2005');
        expect(nos('mar', 2).texto).toContain('JUN 2005');
        expect(nos('dez', 5).texto).toContain('Namorados');
    });

    it('a cena aprovada também é só desenho: sem script, evento, link nem foreignObject', () => {
        expect(cena).not.toMatch(/<script|foreignObject|javascript:|\son[a-z]+\s*=|\b(x?link:)?href\s*=|<(iframe|object|embed|image|use)\b/i);
    });

    it('a cena aprovada e a arte gerada falam das mesmas coisas escritas', () => {
        for (const palavra of ['MODELAGEM', 'PIPOCA', 'LCD NOVO', 'Dona Marlene', 'Gustavo']) expect(cena).toContain(palavra);
        const { texto } = nos('mar', 2);
        for (const palavra of ['MODELAGEM', 'PIPOCA', 'Dona Marlene', 'Gustavo']) expect(texto).toContain(palavra);
    });
});

describe('o contrato de 2005 no motor', () => {
    const g = construirGrafo(conteudo.waypoints, conteudo.ligacoes as [string, string][]);

    it('o dev anda do início a qualquer ponto e a âncora é o chão do primeiro waypoint', () => {
        for (const w of conteudo.waypoints) expect(caminhoMaisCurto(g, conteudo.dev.inicio, w.id).at(-1)).toBe(w.id);
        const inicio = conteudo.waypoints.find((w) => w.id === conteudo.dev.inicio)!;
        expect([inicio.x, inicio.y]).toEqual(conteudo.dev.ancora);
    });

    it('de qualquer objeto dá para chegar a todos os outros só com as setas', () => {
        const objetos = conteudo.objetos;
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

    it('o boleto só existe depois da porta aberta e o Hello só nas tarefas do Passeio', () => {
        const ctx = { conteudo, tarefaId: 'sql-1', mensagens: todas, lidas: new Set<string>(), feitas: 0, total: 5, fechamentoLido: false };
        const ids = (c: typeof ctx) => objetosVisiveis(c).map((o) => o.id);
        expect(ids(ctx)).not.toContain('obj-boleto');
        expect(ids(ctx)).toContain('obj-passeio');
        expect(ids({ ...ctx, tarefaId: 'sql-2' })).not.toContain('obj-passeio');
        expect(ids({ ...ctx, feitas: 5, fechamentoLido: true })).toContain('obj-boleto');
    });

    it('cada conversa da fase chega ao objeto certo: e-mail da Marlene, mensageiro do Gustavo', () => {
        const objeto = (id: string) => conteudo.objetos.find((o) => o.id === id)!;
        const doRemetente = todas.filter((m) => m.de.id !== 'voce');
        expect(mensagemParaAbrir(objeto('obj-email'), doRemetente, new Set())?.id).toBe('sql-1-demanda');
        expect(mensagemParaAbrir(objeto('obj-mensageiro'), doRemetente, new Set())?.canal).toBe('mensageiro');
        expect(doRemetente.find((m) => m.id === 'sql-4-e3')?.canal).toBe('email');
    });
});

describe('a página da fase 4 com o escritório de 2005', () => {
    const t = (n: number) =>
        ({ id: `sql-${n}`, fase: 4, versao: 1, nome: `Tarefa ${n}`, desc: 'd', historia: 'h', enunciado: `Enunciado ${n}`, code: 'SELECT 1;', hl: 0, dt: 'J', db: 't', de: 'J', chefe: n === 5, tela: null, etapas: [{ n: 1, tipo: 'funcionar', titulo: 'E', objetivo: 'O', testes: [{ id: 't1', nome: 'um' }] }] }) as unknown as TarefaDoJogo;
    const fase: FaseDoJogo = { numero: 4, ano: 2005, linguagem: 'SQL', arquivo: 'hello.sql', versao: 1, tarefas: [1, 2, 3, 4, 5].map(t) };
    const vazio = { liberadas: [], total: 3, proxima: null, tentativas: 0, gasto: 0 };
    const progresso = (feitas: number): ProgressoDoJogador => ({ concluida: feitas === 5, tarefas: Object.fromEntries(fase.tarefas.map((x, i) => [x.id, { concluida: i < feitas, etapas: i < feitas ? 1 : 0, dicas: vazio }])) }) as ProgressoDoJogador;
    const escritorio = { ...conteudoJson, passeio_tarefas: [] } as never;

    beforeEach(() => {
        window.localStorage.clear();
        window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
    });
    afterEach(cleanup);

    const abrir = (feitas: number, proxima = '/viagem/4') => render(<Fase fase={fase} progresso={progresso(feitas)} limites={{ tentativas_por_minuto: 30 }} proxima={proxima} escritorio={escritorio} />);

    it('abre na cena de 2005 com o atalho "Ir direto ao código" e a pílula da época', async () => {
        abrir(2);
        await screen.findByRole('group', { name: /Fundos do Galpão, 2005/ });
        expect(screen.getByRole('button', { name: 'Ir direto ao código' })).toBeInTheDocument();
        expect(document.querySelector('.esc')).toHaveAttribute('data-epoca', '2005');
        expect(await screen.findByText('2005 · SQL')).toBeInTheDocument();
    });

    it('a Marlene e o Gustavo falam o bordão, sem pista', async () => {
        abrir(0);
        const grupo = await screen.findByRole('group', { name: /Fundos do Galpão, 2005/ });
        fireEvent.click(grupo.querySelector('[data-objeto="obj-gustavo"]')!);
        await waitFor(() => expect(document.body.textContent).toContain('Em Linux isso é um comando!'), { timeout: 4000 });
        fireEvent.click(grupo.querySelector('[data-objeto="obj-marlene"]')!);
        await waitFor(() => expect(document.body.textContent).toMatch(/liente parado é dinheiro que vai embora/), { timeout: 4000 });
    });

    it('a porta fica trancada enquanto faltam tarefas, e com 5/5 o clique leva à viagem 4 (2005 para 2015)', async () => {
        const { unmount } = abrir(3);
        const grupo = await screen.findByRole('group', { name: /Fundos do Galpão, 2005/ });
        expect(grupo.querySelector('[data-objeto="obj-porta"]')).toHaveAttribute('aria-label', expect.stringContaining('Trancada, 3/5'));
        unmount();

        abrir(5);
        const aberto = await screen.findByRole('group', { name: /Fundos do Galpão, 2005/ });
        const porta = aberto.querySelector('[data-objeto="obj-porta"]')!;
        expect(porta).toHaveAttribute('aria-label', expect.stringContaining('Aberta'));
        fireEvent.click(porta);
        await waitFor(() => expect(router.visit).toHaveBeenCalledWith('/viagem/4'), { timeout: 4000 });
    });
});
