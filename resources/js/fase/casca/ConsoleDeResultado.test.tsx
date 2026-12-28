import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { RespostaDaTentativa, TarefaDoJogo } from '../../tipos';
import type { Jogo } from '../useJogo';
import ConsoleDeResultado from './ConsoleDeResultado';

vi.mock('@inertiajs/react', () => ({ Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>, router: { post: vi.fn() } }));

const tarefa = { id: 'asm-1', fase: 1, etapas: [{ n: 1, tipo: 'funcionar', titulo: 'Funcionar', objetivo: 'o', testes: [{ id: 'a', nome: 'teste a' }] }] } as unknown as TarefaDoJogo;
const resposta = { concluida: false, etapas_concluidas: 1, duracao_ms: null, exemplo: null, resultados: [{ nome: 'teste a', passou: false, mensagem: null }] } as unknown as RespostaDaTentativa;

function jogo(extra: Partial<Jogo>): Jogo {
    return {
        tarefa,
        indice: 0,
        totalDeTarefas: 5,
        faseConcluida: false,
        modo: 'facil',
        preferencia: 'facil',
        etapaNova: null,
        etapaDoEnvio: null,
        envio: { tipo: 'ocioso' },
        espera: 0,
        resposta: null,
        carregarEtapa: vi.fn(),
        proximaTarefa: vi.fn(),
        progressoDe: () => ({ concluida: false, etapas: 0 }),
        ...extra,
    } as unknown as Jogo;
}

const config = { rotuloProxima: 'Próxima tarefa', rotuloFechar: 'Fechar' } as never;

function montar(j: Jogo) {
    return render(<ConsoleDeResultado jogo={j} config={config} proxima="/viagem/1" logado abas={[]} ativa="resultado" onEscolher={() => {}} />);
}

describe('ConsoleDeResultado', () => {
    it('"Você venceu uma etapa" vem primeiro, em verde, antes do resultado e dos avisos', () => {
        const { container } = montar(jogo({ etapaNova: 2, resposta, envio: { tipo: 'pronto', resposta } }));
        const painel = container.querySelector('.casca-console-painel') as HTMLElement;
        const aviso = screen.getByText(/Você venceu uma etapa/).closest('p') as HTMLElement;
        expect(painel.firstElementChild).toBe(aviso);
        expect(aviso).toHaveClass('aviso-ok');
        expect(screen.getByRole('button', { name: 'Carregar etapa 2' })).toBeInTheDocument();
    });

    it('ao executar, o console volta ao topo; tarefa concluída rola até o fechamento', () => {
        const rolar = vi.fn();
        Element.prototype.scrollIntoView = rolar;
        const { container, rerender } = montar(jogo({ resposta, envio: { tipo: 'ocioso' } }));
        const painel = container.querySelector('.casca-console-painel') as HTMLElement;
        painel.scrollTop = 150;
        rerender(<ConsoleDeResultado jogo={jogo({ resposta, envio: { tipo: 'enviando' } })} config={config} proxima="/viagem/1" logado abas={[]} ativa="resultado" onEscolher={() => {}} />);
        expect(painel.scrollTop).toBe(0);

        const feita = { ...resposta, concluida: true } as RespostaDaTentativa;
        rerender(<ConsoleDeResultado jogo={jogo({ resposta: feita, envio: { tipo: 'pronto', resposta: feita }, progressoDe: () => ({ concluida: true, etapas: 1 }) as never })} config={config} proxima="/viagem/1" logado abas={[]} ativa="resultado" onEscolher={() => {}} />);
        expect(rolar).toHaveBeenCalledWith({ block: 'nearest' });
    });
});
