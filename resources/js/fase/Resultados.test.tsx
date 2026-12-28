import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { RespostaDaTentativa, TarefaDoJogo } from '../tipos';
import Resultados, { contarResultados } from './Resultados';

const teste = (id: string) => ({ id, nome: `teste ${id}` });
const tarefa = {
    id: 'asm-1',
    etapas: [
        { n: 1, tipo: 'funcionar', titulo: 'Funcionar', objetivo: 'o', testes: [teste('a'), teste('b')] },
        { n: 2, tipo: 'borda', titulo: 'Borda', objetivo: 'o', testes: [teste('c')] },
        { n: 3, tipo: 'limite', titulo: 'Limite', objetivo: 'o', testes: [teste('d'), teste('e')] },
    ],
} as unknown as TarefaDoJogo;

function resposta(extra: Record<string, unknown>): RespostaDaTentativa {
    return { tarefa: 'asm-1', situacao: 'reprovada', concluida: false, etapas_total: 3, etapas_concluidas: 0, proxima_etapa: null, fase_concluida: false, duracao_ms: null, exemplo: null, resultados: [], ...extra } as unknown as RespostaDaTentativa;
}

const ok = (nome: string) => ({ nome, passou: true, mensagem: null });
const falha = (nome: string, mensagem: string | null = null) => ({ nome, passou: false, mensagem });

describe('Resultados', () => {
    it('o erro de montagem aparece uma vez, não em cada teste', () => {
        const m = 'O programa não foi montado. Linha 14: XCHG precisa de 2 operandos.';
        render(<Resultados tarefa={tarefa} resposta={resposta({ resultados: [falha('teste a', m), falha('teste b', m), falha('teste c', m), falha('teste d', m), falha('teste e', m)] })} />);
        expect(screen.getAllByText(m)).toHaveLength(1);
        expect(screen.getByRole('alert')).toHaveTextContent(m);
    });

    it('uma mensagem comum de teste continua no teste dela', () => {
        render(<Resultados tarefa={tarefa} resposta={resposta({ resultados: [falha('teste a', 'AX terminou com 0'), ok('teste b')] })} />);
        expect(screen.getByText('AX terminou com 0')).toBeInTheDocument();
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('etapas que a API manda como bloqueadas aparecem fechadas, sem lista de testes', () => {
        render(<Resultados tarefa={tarefa} resposta={resposta({ resultados: [ok('teste a'), falha('teste b')], etapas_bloqueadas: [{ n: 2, testes: 1 }, { n: 3, testes: 2 }] })} etapaEnviada={1} />);
        expect(screen.getByText('Bloqueada: vença a etapa anterior para ver os 2 testes desta.')).toBeInTheDocument();
        expect(screen.getByText('Bloqueada: vença a etapa anterior para ver os 1 testes desta.')).toBeInTheDocument();
        expect(screen.queryByText('teste d')).toBeNull();
        expect(screen.getByRole('status')).toHaveTextContent('1 de 2 testes passaram.');
    });

    it('a etapa que este envio abriu não aparece em vermelho: fica liberada e fora da conta', () => {
        const r = resposta({ etapas_concluidas: 2, resultados: [ok('teste a'), ok('teste b'), ok('teste c'), falha('teste d', 'AX errado'), falha('teste e')], etapas_bloqueadas: [] });
        render(<Resultados tarefa={tarefa} resposta={r} etapaEnviada={2} />);
        expect(screen.getByText('Etapa liberada. Execute de novo para testá-la.')).toBeInTheDocument();
        expect(screen.queryByText('AX errado')).toBeNull();
        expect(screen.getByRole('status')).toHaveTextContent('Etapa 2 concluída: 3 de 3 testes passaram.');
        expect(screen.getByRole('status')).toHaveClass('ok');
        expect(contarResultados(tarefa, r, 2)).toEqual({ passaram: 3, total: 3 });
        expect(contarResultados(tarefa, r, null)).toEqual({ passaram: 3, total: 5 });
    });
});
