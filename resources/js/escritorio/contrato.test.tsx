import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { FaseDoJogo, ProgressoDoJogador, TarefaDoJogo } from '../tipos';
import Fase from '../paginas/Fase';
import { carregarEscritorio, temEscritorio } from './registro';
import { cenarioDe, Cenario1985, Dev1985 } from './1985/Arte1985';
import conteudoJson from '../../../docs/escritorios/1985.json';
import cenaSvg from '../../../docs/v2/telas/1985/cena.svg?raw';
import registroFonte from './registro.ts?raw';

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

// A arte é lida como texto (o Vite entrega o arquivo como string), sem depender de módulos do Node.
const artes = import.meta.glob<string>('./*/Arte*.tsx', { query: '?raw', import: 'default', eager: true });
const contratos = import.meta.glob<string>('../../../docs/escritorios/*.json', { query: '?raw', import: 'default', eager: true });

describe('registro das épocas', () => {
    it('tem uma linha por época, e cada época registrada tem o contrato e a arte', () => {
        const linhas = registroFonte.match(/^\s+\d{4}: \(\) => import\(.+\)\.then\(.+\),$/gm) ?? [];
        const registrados = linhas.map((l) => Number(l.trim().slice(0, 4)));
        expect(registrados).toContain(1985);
        expect(registrados).toContain(2026);
        expect(new Set(registrados).size).toBe(registrados.length);
        for (const ano of registrados) {
            expect(temEscritorio(ano)).toBe(true);
            expect(Object.keys(contratos)).toContain(`../../../docs/escritorios/${ano}.json`);
            expect(Object.keys(artes)).toContain(`./${ano}/Arte${ano}.tsx`);
        }
        expect(registrados.length).toBeLessThanOrEqual(6);
        expect(carregarEscritorio(1899)).toBeNull();
        // Nome que vem de fora nunca vira chave do registro.
        expect(temEscritorio('constructor' as unknown as number)).toBe(false);
    });

    it('o pacote de 1985 traz a pílula e escolhe a variante do cenário pelo progresso', async () => {
        const pacote = await carregarEscritorio(1985)!;
        expect(pacote.pilula).toBe('1985 · Assembly');
        expect(pacote.epocaDoCenario(0, false)).toBe('jan');
        expect(pacote.epocaDoCenario(1, false)).toBe('jan');
        expect(pacote.epocaDoCenario(2, false)).toBe('mar');
        expect(pacote.epocaDoCenario(4, false)).toBe('mar');
        expect(pacote.epocaDoCenario(5, false)).toBe('mar');
        expect(pacote.epocaDoCenario(5, true)).toBe('dez');
        expect(cenarioDe(0)).toBe('jan');
    });
});

describe('a arte do escritório é só desenho', () => {
    const fontes: [string, string][] = [...Object.entries(artes), ['docs/v2/telas/1985/cena.svg', cenaSvg]];
    it('acha a arte de 1985', () => expect(Object.keys(artes)).toContain('./1985/Arte1985.tsx'));

    it.each(fontes)('%s não tem script, evento, link nem foreignObject', (_nome, fonte) => {
        // Os comentários do cabeçalho podem citar o que a arte não leva; só o código conta.
        const texto = fonte.replace(/^\s*\/\/.*$/gm, '');
        expect(texto).not.toMatch(/<script/i);
        expect(texto).not.toMatch(/\son[a-z]+\s*=/i);
        expect(texto).not.toMatch(/foreignObject/i);
        expect(texto).not.toMatch(/javascript:/i);
        expect(texto).not.toMatch(/\b(x?link:)?href\s*=/i);
        expect(texto).not.toMatch(/dangerouslySetInnerHTML/);
        expect(texto).not.toMatch(/<(iframe|object|embed|image|use)\b/i);
    });

    it('o que a cena desenha em cada estado fica dentro do orçamento de nós', () => {
        const contar = (e: 'jan' | 'mar' | 'dez') => {
            const { container, unmount } = render(
                <svg>
                    <Cenario1985 epoca={e} feitas={2} />
                    <Dev1985 />
                </svg>,
            );
            const n = container.querySelectorAll('*').length;
            unmount();
            return n;
        };
        const nos = { jan: contar('jan'), mar: contar('mar'), dez: contar('dez') };
        // A meta do plano é 300 nós por estado. O gerador (tools/escritorio/gerar-cena.mjs) junta formas de mesma cor e o 1985 caiu de ~530 para ~295 (ENZ-232).
        for (const n of Object.values(nos)) expect(n).toBeLessThanOrEqual(300);
        expect(nos.jan).toBeGreaterThan(100);
    });

    it('a etiqueta da porta mostra as tarefas feitas', () => {
        const { container } = render(
            <svg>
                <Cenario1985 epoca="jan" feitas={3} />
            </svg>,
        );
        expect(container.textContent).toContain('3/5');
    });
});

describe('a página da fase com o escritório', () => {
    const t = (n: number) =>
        ({ id: `asm-${n}`, fase: 1, versao: 1, nome: `Tarefa ${n}`, desc: 'd', historia: 'h', enunciado: `Enunciado ${n}`, code: 'MOV AX, 1\nEND', hl: 0, dt: 'J', db: 't', de: 'J', chefe: n === 5, tela: null, etapas: [{ n: 1, tipo: 'funcionar', titulo: 'E', objetivo: 'O', testes: [{ id: 't1', nome: 'um' }] }] }) as unknown as TarefaDoJogo;
    const fase: FaseDoJogo = { numero: 1, ano: 1985, linguagem: 'Assembly', arquivo: 'hello.asm', versao: 1, tarefas: [1, 2, 3, 4, 5].map(t) };
    const vazio = { liberadas: [], total: 3, proxima: null, tentativas: 0, gasto: 0 };
    const progresso = (feitas: number): ProgressoDoJogador => ({ concluida: feitas === 5, tarefas: Object.fromEntries(fase.tarefas.map((x, i) => [x.id, { concluida: i < feitas, etapas: i < feitas ? 1 : 0, dicas: vazio }])) }) as ProgressoDoJogador;
    const escritorio = { ...conteudoJson, passeio_tarefas: [] } as never;

    beforeEach(() => {
        window.localStorage.clear();
        window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
    });
    afterEach(cleanup);

    it('com a flag desligada (prop null) nada do escritório existe e "Fechar a fase" é o do v1', () => {
        render(<Fase fase={fase} progresso={progresso(5)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" escritorio={null} />);
        expect(document.querySelector('.esc, .escritorio-voltar, .fase-escritorio')).toBeNull();
        expect(screen.getByRole('region', { name: 'Editor' })).toBeVisible();
        expect(screen.queryByText('Ir à porta do escritório')).toBeNull();
    });

    it('com o escritório ligado, abre na cena e troca para o editor e de volta sem perder o rascunho', async () => {
        render(<Fase fase={fase} progresso={progresso(0)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" escritorio={escritorio} />);
        await screen.findByRole('group', { name: /Laboratório de Micros, 1985/ });
        expect(document.querySelector('.fase-codigo')).toHaveAttribute('hidden');

        fireEvent.click(screen.getByRole('button', { name: 'Ir direto ao código' }));
        await waitFor(() => expect(document.querySelector('.fase-codigo')).not.toHaveAttribute('hidden'));
        expect(window.localStorage.getItem('hello:escritorio:local')).toBe('editor');
        expect(document.querySelector('.esc')).toBeNull();

        // O editor continuou montado por baixo: o mesmo elemento volta sem recarregar.
        const editor = document.querySelector('.fase-codigo');
        fireEvent.click(screen.getByRole('button', { name: /Voltar ao escritório/ }));
        await screen.findByRole('group', { name: /Laboratório de Micros, 1985/ });
        expect(document.querySelector('.fase-codigo')).toBe(editor);
    });

    it('a preferência "ir direto ao código" faz a fase abrir no editor', () => {
        window.localStorage.setItem('hello:escritorio:local', 'editor');
        render(<Fase fase={fase} progresso={progresso(0)} limites={{ tentativas_por_minuto: 30 }} proxima="/viagem/1" escritorio={escritorio} />);
        expect(document.querySelector('.esc')).toBeNull();
        expect(screen.getByRole('button', { name: /Voltar ao escritório/ })).toBeInTheDocument();
    });
});
