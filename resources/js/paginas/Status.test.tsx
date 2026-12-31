import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', async () => (await import('../componentes/inertiaFalso')).falso);

import Status, { formatarTempo } from './Status';

const servicos = [
    { nome: 'Aplicação', estado: 'no_ar' as const },
    { nome: 'Banco do jogo', estado: 'no_ar' as const },
    { nome: 'Banco descartável', estado: 'fora' as const },
];

const base = { janela_dias: 7, gerado_em: '2026-12-24T12:00:00+00:00', servicos };

describe('Status', () => {
    it('mostra mediana, p95, correções e falhas de cada fase, e a cota do dia', () => {
        render(
            <Status
                {...base}
                correcao={{
                    fases: [
                        { numero: 1, ano: 1985, nome: 'Assembly', correcoes: 7, mediana_ms: 300, p95_ms: 1200, falhas: 2 },
                        { numero: 4, ano: 2005, nome: 'SQL', correcoes: 4, mediana_ms: 250, p95_ms: 400, falhas: 0 },
                    ],
                }}
                ia={{ usados: 5, limite: 100 }}
            />,
        );

        const linhas = screen.getAllByRole('row');
        const assembly = within(linhas[1]);
        expect(assembly.getByRole('rowheader', { name: /Assembly/ })).toBeInTheDocument();
        expect(assembly.getByText('300 ms')).toBeInTheDocument();
        expect(assembly.getByText('1,2 s')).toBeInTheDocument();
        expect(assembly.getByText('2')).toBeInTheDocument();
        expect(within(linhas[2]).getByText('250 ms')).toBeInTheDocument();

        expect(screen.getByText('5 de 100', { selector: 'strong' })).toBeInTheDocument();
        const barra = screen.getByRole('progressbar', { name: 'Pedidos ao provedor de IA usados hoje' });
        expect(barra).toHaveAttribute('aria-valuenow', '5');
        expect(barra).toHaveAttribute('aria-valuemax', '100');
        expect(barra.firstElementChild).toHaveStyle({ width: '5%' });
    });

    it('com 0 pedidos a barra fica vazia, e a legenda de IA desligada aparece só quando o servidor diz que está desligada', () => {
        const { unmount } = render(<Status {...base} correcao={{ fases: [] }} ia={{ usados: 0, limite: 100 }} />);
        expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
        expect(screen.getByRole('progressbar').firstElementChild).toHaveStyle({ width: '0%' });
        expect(screen.queryByText(/IA ao vivo desligada/)).not.toBeInTheDocument();
        unmount();

        render(<Status {...base} correcao={{ fases: [] }} ia={{ usados: 0, limite: 100, ao_vivo: false }} />);
        expect(screen.getByText(/IA ao vivo desligada/)).toBeInTheDocument();
    });

    it('com limite 0 a barra não divide por zero', () => {
        render(<Status {...base} correcao={{ fases: [] }} ia={{ usados: 0, limite: 0 }} />);
        expect(screen.getByRole('progressbar').firstElementChild).toHaveStyle({ width: '0%' });
    });

    it('lista os serviços com o texto do estado, não só a cor', () => {
        render(<Status {...base} correcao={{ fases: [] }} ia={{ usados: 0, limite: 100 }} />);

        expect(screen.getByText('Banco descartável').parentElement).toHaveTextContent('Fora do ar');
        expect(screen.getByText('Aplicação').parentElement).toHaveTextContent('No ar');
    });

    it('sem nenhuma correção, a página abre sem erro e explica', () => {
        render(
            <Status
                {...base}
                correcao={{
                    fases: [
                        { numero: 1, ano: 1985, nome: 'Assembly', correcoes: 0, mediana_ms: null, p95_ms: null, falhas: 0 },
                    ],
                }}
                ia={{ usados: 0, limite: 100 }}
            />,
        );

        expect(screen.getByText(/Nenhuma correção nesta janela ainda/)).toBeInTheDocument();
        expect(screen.getByText(/primeira tarefa que o servidor corrigir/)).toBeInTheDocument();
        expect(screen.getAllByText('sem dados')).toHaveLength(2);
    });

    it('tem o link "Ver por dentro" para a folha /spec', () => {
        render(<Status {...base} correcao={{ fases: [] }} ia={{ usados: 0, limite: 100 }} />);

        expect(screen.getByRole('link', { name: 'Ver por dentro' })).toHaveAttribute('href', '/spec');
    });

    it('sem o bloco do escritório (flag desligado) a seção não aparece', () => {
        render(<Status {...base} correcao={{ fases: [] }} ia={{ usados: 0, limite: 100 }} escritorio={null} />);
        expect(screen.queryByText('Visitas ao escritório por época')).not.toBeInTheDocument();
    });

    it('com o bloco do escritório mostra visitas e jogadores por época, e "poucos dados" quando o servidor manda nulo', () => {
        render(
            <Status
                {...base}
                correcao={{ fases: [] }}
                ia={{ usados: 0, limite: 100 }}
                escritorio={{
                    fases: [
                        { numero: 1, ano: 1985, visitas: 36, jogadores: 6 },
                        { numero: 2, ano: 1989, visitas: null, jogadores: null },
                    ],
                }}
            />,
        );
        const tabela = screen.getByRole('table', { name: 'Visitas ao escritório por época' });
        const linhas = within(tabela).getAllByRole('row');
        expect(within(linhas[1]).getByText('36')).toBeInTheDocument();
        expect(within(linhas[1]).getByText('6')).toBeInTheDocument();
        expect(within(linhas[2]).getByText('poucos dados')).toBeInTheDocument();
    });

    it('se os números não puderam ser lidos, avisa em vez de quebrar', () => {
        render(<Status {...base} correcao={null} ia={null} />);

        expect(screen.getByText(/Não foi possível ler os números agora/)).toBeInTheDocument();
        expect(screen.getByText(/Não foi possível ler a cota agora/)).toBeInTheDocument();
    });
});

describe('formatarTempo', () => {
    it('usa milissegundos até 999 e segundos depois, com vírgula', () => {
        expect(formatarTempo(null)).toBe('sem dados');
        expect(formatarTempo(0)).toBe('0 ms');
        expect(formatarTempo(999)).toBe('999 ms');
        expect(formatarTempo(1000)).toBe('1 s');
        expect(formatarTempo(1250)).toBe('1,3 s');
    });
});
