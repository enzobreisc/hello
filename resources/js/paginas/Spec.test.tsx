import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', async () => (await import('../componentes/inertiaFalso')).falso);

import Spec, { type ProtecaoSpec } from './Spec';

const TABELA = 'tests/Feature/Seguranca/TabelaDeSegurancaTest.php';

const protecoes: ProtecaoSpec[] = [
    { linha: 1, risco: 'Laço infinito em Assembly', regra: 'parado em 10 mil instruções', teste: { arquivo: TABELA, titulo: 'linha 1, laço' } },
    { linha: 2, risco: 'Consulta pesada', regra: 'cancelada em 5 s por outra conexão', teste: { arquivo: TABELA, titulo: 'linha 2, consulta' } },
    { linha: 3, risco: 'Consulta que tenta ler outro jogador', regra: 'um usuário por tentativa', teste: { arquivo: TABELA, titulo: 'linha 3, ler' } },
    { linha: 4, risco: 'Banco descartável invadido', regra: 'outro projeto', teste: { arquivo: TABELA, titulo: 'linha 4, banco' } },
    { linha: 5, risco: 'Restos de tentativas antigas', regra: 'esquemas com mais de 10 min', teste: { arquivo: TABELA, titulo: 'linha 5, restos' } },
    { linha: 6, risco: 'JavaScript, C ou PHP hostil', regra: 'roda no navegador', teste: { arquivo: TABELA, titulo: 'linha 6, js' } },
    { linha: 7, risco: 'Texto que dá ordens ao agente', regra: 'lista fixa', teste: { arquivo: TABELA, titulo: 'linha 7, texto' } },
    { linha: 8, risco: 'Alguém gastando a cota de IA', regra: 'limite por jogador e por IP', teste: { arquivo: TABELA, titulo: 'linha 8, cota' } },
    { linha: 9, risco: 'Recuperar senha usada para descobrir ou tomar contas', regra: 'token de uso único', teste: { arquivo: TABELA, titulo: 'linha 9, senha' } },
];

const camadas = [
    { nome: 'Servidor', valor: 'Laravel 13' },
    { nome: 'Custo', valor: 'zero, sem cartão' },
];

const fetchEspiao = vi.fn();

beforeEach(() => {
    vi.stubGlobal('fetch', fetchEspiao);
});

afterEach(() => {
    vi.unstubAllGlobals();
    fetchEspiao.mockReset();
});

describe('Folha de especificações', () => {
    it('mostra as nove proteções, cada uma com o teste que a cobre', () => {
        render(<Spec protecoes={protecoes} camadas={camadas} numeros={null} />);

        const linhas = screen.getAllByRole('row').slice(1, 10);
        expect(linhas).toHaveLength(9);
        expect(within(linhas[0]).getByRole('rowheader', { name: 'Laço infinito em Assembly' })).toBeInTheDocument();
        expect(within(linhas[0]).getByText('✓ teste')).toBeInTheDocument();
        const link = within(linhas[0]).getByRole('link', { name: /TabelaDeSegurancaTest\.php/ });
        expect(link).toHaveAttribute('href', `https://github.com/enzobreisc/hello/blob/main/${TABELA}`);
        expect(link).toHaveAttribute('target', '_blank');
        expect(within(linhas[0]).getByTitle('linha 1, laço')).toBeInTheDocument();
    });

    it('cada célula da tabela de proteções leva o rótulo da coluna, para virar cartão no celular', () => {
        render(<Spec protecoes={protecoes} camadas={camadas} numeros={null} />);

        const tabela = screen.getByRole('table', { name: /Riscos, regra de cada proteção/ });
        const linhas = within(tabela).getAllByRole('row').slice(1);
        expect(linhas).toHaveLength(9);
        for (const linha of linhas) {
            const rotulos = Array.from(linha.querySelectorAll('[data-rotulo]')).map((c) => c.getAttribute('data-rotulo'));
            expect(rotulos).toEqual(['Nº', 'Risco', 'Limite ou regra', 'Teste']);
        }
    });

    it('o rodapé de números só aparece quando o arquivo de números existe', () => {
        const { unmount } = render(<Spec protecoes={protecoes} camadas={camadas} numeros={null} />);
        expect(screen.queryByText('testes PHP (composer test)')).not.toBeInTheDocument();
        unmount();

        render(<Spec protecoes={protecoes} camadas={camadas} numeros={{ testes_php: 12, testes_front: 34, checagens: 2 }} />);
        expect(screen.getByText('testes PHP (composer test)')).toBeInTheDocument();
        expect(screen.getByText('12')).toBeInTheDocument();
        expect(screen.getByText('34')).toBeInTheDocument();
        expect(screen.getByText('2', { selector: 'dd' })).toBeInTheDocument();
    });

    it('o ensaio de abuso mostra um exemplo fixo, sem chamar o servidor', () => {
        render(<Spec protecoes={protecoes} camadas={camadas} numeros={null} />);

        expect(screen.queryByRole('region', { name: /Exemplo ilustrativo/ })).not.toBeInTheDocument();
        fireEvent.click(screen.getAllByRole('button', { name: 'Ver exemplo' })[0]);

        const exemplo = screen.getByRole('region', { name: 'Exemplo ilustrativo: Assembly' });
        expect(exemplo).toHaveTextContent('parado em 10.000 instruções');
        expect(exemplo).toHaveTextContent('Nada foi executado.');
        expect(fetchEspiao).not.toHaveBeenCalled();
    });
});
