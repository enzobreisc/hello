import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ConteudoFacil, GuiaDaLinguagem as Guia, RespostaDaTentativa, ResumoDePistas, TarefaDoJogo } from '../tipos';
import ContadorDeTentativas from './ContadorDeTentativas';
import GuiaDaLinguagem from './GuiaDaLinguagem';
import PassosGuiados from './PassosGuiados';
import Pistas from './Pistas';
import ResumoDaTarefa from './ResumoDaTarefa';
import Resultados from './Resultados';
import SolucaoDaTarefa from './SolucaoDaTarefa';
import { chaveDoRascunho } from './useJogo';

vi.mock('@inertiajs/react', () => ({ router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() } }));

beforeEach(() => window.localStorage.clear());
afterEach(() => vi.restoreAllMocks());

const guia: Guia = {
    linguagem: 'asm',
    titulo: 'Assembly em 10 minutos',
    secoes: [{ titulo: 'Registradores', itens: [{ codigo: 'MOV AX, 5', explicacao: 'Põe 5 em AX.' }] }],
    armadilhas: ['Esquecer de zerar o AX'],
    glossario: [],
};

describe('Pistas por modo', () => {
    const dicas = (extra: Partial<ResumoDePistas> = {}): ResumoDePistas => ({ liberadas: [], total: 3, proxima: { nivel: 2, rotulo: 'Dica média', custo: 0 }, tentativas: 0, gasto: 0, ...extra });

    it('Fácil: libera na hora, sem confirmação e mesmo sem tentativa, e diz que é grátis', async () => {
        const liberar = vi.fn().mockResolvedValue(undefined);
        render(<Pistas dicas={dicas({ livres: true })} erro={null} onLiberar={liberar} modo="facil" />);
        await act(async () => fireEvent.click(screen.getByRole('button', { name: /Ver pista grátis/ })));
        expect(liberar).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('group', { name: 'Confirmar pista' })).not.toBeInTheDocument();
        expect(screen.getByText(/pistas são grátis/)).toBeInTheDocument();
    });

    it('Normal: pede confirmação com o custo e exige tentar antes', () => {
        render(<Pistas dicas={dicas({ proxima: { nivel: 2, rotulo: 'Dica média', custo: 25 } })} erro={null} onLiberar={vi.fn()} modo="normal" />);
        expect(screen.getByRole('button', { name: /Pedir pista/ })).toBeDisabled();
        expect(screen.getByText('Envie mais 2 tentativas antes de pedir esta pista.')).toBeInTheDocument();
    });

    it('Difícil: nem o botão aparece', () => {
        const { container } = render(<Pistas dicas={dicas()} erro={null} onLiberar={vi.fn()} modo="dificil" />);
        expect(container).toBeEmptyDOMElement();
    });

    it('pistas já abertas no Fácil aparecem como grátis', () => {
        render(<Pistas dicas={dicas({ livres: true, liberadas: [{ nivel: 1, rotulo: 'Dica sutil', custo: 0, texto: 'Olhe o CX.' }] })} erro={null} onLiberar={vi.fn()} modo="facil" />);
        expect(screen.getByText('(grátis)')).toBeInTheDocument();
    });
});

describe('Guia da linguagem', () => {
    it('Fácil: abre por padrão e busca o guia na hora, com glossário e armadilhas', async () => {
        const buscar = vi.fn().mockResolvedValue({ ...guia, glossario: [{ termo: 'registrador', definicao: 'Uma gaveta.' }] });
        const { container } = render(<GuiaDaLinguagem linguagem="asm" tarefa="asm-1" abertoPorPadrao buscar={buscar} glossarioDaTarefa={[{ termo: 'acumulador', definicao: 'Onde a soma fica.' }]} />);
        expect(container.querySelector('details')).toHaveAttribute('open');
        expect(await screen.findByText('MOV AX, 5')).toBeInTheDocument();
        expect(screen.getByText('registrador')).toBeInTheDocument();
        expect(screen.getByText('acumulador')).toBeInTheDocument();
        expect(screen.getByText('Esquecer de zerar o AX')).toBeInTheDocument();
        expect(buscar).toHaveBeenCalledWith('asm', 'asm-1');
    });

    it('Normal: fechado e sem buscar nada até o jogador abrir', async () => {
        const buscar = vi.fn().mockResolvedValue(guia);
        const { container } = render(<GuiaDaLinguagem linguagem="asm" tarefa="asm-1" abertoPorPadrao={false} buscar={buscar} />);
        expect(container.querySelector('details')).not.toHaveAttribute('open');
        expect(buscar).not.toHaveBeenCalled();
        const detalhes = container.querySelector('details') as HTMLDetailsElement;
        detalhes.open = true;
        fireEvent(detalhes, new Event('toggle'));
        expect(await screen.findByText('MOV AX, 5')).toBeInTheDocument();
        expect(buscar).toHaveBeenCalledTimes(1);
    });

    it('se o guia não abre, diz isso e deixa tentar de novo', async () => {
        const buscar = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(guia);
        render(<GuiaDaLinguagem linguagem="asm" tarefa="asm-1" abertoPorPadrao buscar={buscar} />);
        expect(await screen.findByText(/O guia não abriu agora/)).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
        expect(await screen.findByText('MOV AX, 5')).toBeInTheDocument();
    });
});

describe('Passos guiados', () => {
    const conteudo: ConteudoFacil = {
        visao_geral: 'Somar uma lista é como somar a conta do mercado.',
        pre_requisitos: ['Saber o que é um registrador'],
        passos: [
            { etapa: 1, titulo: 'Zerar o acumulador', explicacao: 'Comece do zero.', exemplo_minimo: 'XOR AX, AX' },
            { etapa: 2, titulo: 'Andar pela lista', explicacao: 'Some um a um.', exemplo_minimo: 'ADD AX, [SI]' },
        ],
        glossario: [],
    };

    it('mostra só os passos da etapa e deixa marcar como concluído (e guarda a marca)', () => {
        const { unmount } = render(<PassosGuiados tarefa="asm-1" conteudo={conteudo} etapa={1} />);
        expect(screen.getByText('Zerar o acumulador')).toBeInTheDocument();
        expect(screen.queryByText('Andar pela lista')).not.toBeInTheDocument();
        expect(screen.getByText('XOR AX, AX')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('checkbox'));
        expect(screen.getByRole('checkbox')).toBeChecked();
        unmount();
        render(<PassosGuiados tarefa="asm-1" conteudo={conteudo} etapa={1} />);
        expect(screen.getByRole('checkbox')).toBeChecked();
    });

    it('os passos de etapas já vencidas contam como concluídos', () => {
        render(<PassosGuiados tarefa="asm-1" conteudo={conteudo} etapa={2} />);
        expect(screen.getByText('Andar pela lista')).toBeInTheDocument();
        expect(screen.getByText('1 passo de etapa anterior já está concluído.')).toBeInTheDocument();
    });

    it('etapa sem passos escritos não trava: aponta o guia e as pistas', () => {
        render(<PassosGuiados tarefa="asm-1" conteudo={{ ...conteudo, passos: [] }} etapa={1} />);
        expect(screen.getByText(/pistas \(grátis\)/)).toBeInTheDocument();
    });
});

describe('Solução comentada', () => {
    it('antes das 5 falhas, só explica quando abre e quantas faltam', () => {
        render(<SolucaoDaTarefa falhas={3} disponivel={false} comAjuda={false} solucao={null} erro={null} onVer={vi.fn()} />);
        expect(screen.queryByRole('button', { name: /Ver solução/ })).not.toBeInTheDocument();
        expect(screen.getByText(/Falhas nesta etapa: 3 de 5/)).toBeInTheDocument();
    });

    it('depois das 5 falhas, avisa que perde os pontos e só pede ao servidor depois de confirmar', async () => {
        const onVer = vi.fn().mockResolvedValue(undefined);
        render(<SolucaoDaTarefa falhas={5} disponivel comAjuda={false} solucao={null} erro={null} onVer={onVer} />);
        fireEvent.click(screen.getByRole('button', { name: 'Ver solução comentada' }));
        expect(onVer).not.toHaveBeenCalled();
        expect(screen.getByText(/feita com ajuda/)).toBeInTheDocument();
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Ver a solução' })));
        expect(onVer).toHaveBeenCalledTimes(1);
    });

    it('mostra o código comentado que o servidor mandou, com o aviso', () => {
        render(<SolucaoDaTarefa falhas={5} disponivel comAjuda solucao={{ etapa: 1, solucao: 'XOR AX, AX ; zera', com_ajuda: true, aviso: 'Feita com ajuda: sem pontos.' }} erro={null} onVer={vi.fn()} />);
        expect(screen.getByText('XOR AX, AX ; zera')).toBeInTheDocument();
        expect(screen.getByText('Feita com ajuda: sem pontos.')).toBeInTheDocument();
    });
});

describe('Contador de tentativas (Difícil)', () => {
    it('mostra usadas, limite e o que resta', () => {
        render(<ContadorDeTentativas tentativas={{ usadas: 2, limite: 3, restantes: 1 }} />);
        expect(screen.getByText('Tentativas nesta etapa: 2 de 3')).toBeInTheDocument();
        expect(screen.getByText('(resta 1)')).toBeInTheDocument();
    });

    it('quando acabam, diz como seguir', () => {
        render(<ContadorDeTentativas tentativas={{ usadas: 3, limite: 3, restantes: 0 }} />);
        expect(screen.getByText(/As tentativas desta etapa acabaram/)).toBeInTheDocument();
    });
});

describe('Resultados por modo', () => {
    const tarefa: TarefaDoJogo = {
        id: 'asm-1', fase: 1, versao: 1, nome: 'Somar', desc: 'x', historia: '', enunciado: 'e', code: '', hl: -1, dt: '', db: '', de: '', chefe: false, tela: null,
        etapas: [{ n: 1, tipo: 'funcionar', titulo: 'Fazer somar', objetivo: 'Some tudo.', testes: [{ id: 'a', nome: 'soma' }] }],
    };
    const base: RespostaDaTentativa = { tarefa: 'asm-1', situacao: 'reprovada', concluida: false, etapas_total: 1, etapas_concluidas: 0, proxima_etapa: null, fase_concluida: false, duracao_ms: 3, exemplo: null, resultados: [] };

    it('Fácil: o que o teste confere e o erro explicado em três partes', () => {
        render(
            <Resultados
                tarefa={tarefa}
                resposta={{
                    ...base,
                    resultados: [{ nome: 'soma', passou: false, mensagem: 'AX não terminou', explicacao: 'Confere a soma da lista.', didatico: { sintoma: 'AX veio errado', causa: 'Faltou zerar', como_corrigir: 'Zere AX antes do laço' } }],
                }}
            />,
        );
        expect(screen.getByText('Confere a soma da lista.')).toBeInTheDocument();
        expect(screen.getByText('AX veio errado')).toBeInTheDocument();
        expect(screen.getByText('Faltou zerar')).toBeInTheDocument();
        expect(screen.getByText('Zere AX antes do laço')).toBeInTheDocument();
    });

    it('Fácil: o erro geral do programa (ex.: não montou) também aparece', () => {
        render(<Resultados tarefa={tarefa} resposta={{ ...base, didatico_geral: { sintoma: 'Não montou', causa: 'Erro de digitação', como_corrigir: 'Confira as vírgulas' }, resultados: [{ nome: 'soma', passou: false, mensagem: null }] }} />);
        expect(screen.getByText('Confira as vírgulas')).toBeInTheDocument();
    });

    it('Difícil: só "Teste N" e passou ou não passou, sem mensagem', () => {
        render(<Resultados tarefa={{ ...tarefa, etapas: [{ ...tarefa.etapas[0], testes: [{ id: 'e1-t1', nome: 'Teste 1' }] }] }} resposta={{ ...base, resultados: [{ nome: 'Teste 1', passou: false, mensagem: null }] }} />);
        expect(screen.getByText('Teste 1')).toBeInTheDocument();
        expect(screen.getByText(': não passou')).toBeInTheDocument();
        expect(screen.queryByText('AX não terminou')).not.toBeInTheDocument();
    });
});

describe('Resumo da tarefa', () => {
    it('mostra modo, pontos e a conta', () => {
        render(<ResumoDaTarefa resumo={{ modo: 'dificil', pontos: 170, com_ajuda: false, custo_dicas: 0, tentativas: 3, multiplicador: 1.5 }} />);
        expect(screen.getByText('Tarefa concluída')).toBeInTheDocument();
        expect(screen.getByText('170 pontos')).toBeInTheDocument();
        expect(screen.getByText(/multiplicador x1,5/)).toBeInTheDocument();
        expect(screen.getByText('3 envios nesta tarefa.')).toBeInTheDocument();
    });

    it('com ajuda: 0 pontos e fora do ranking', () => {
        render(<ResumoDaTarefa resumo={{ modo: 'facil', pontos: 0, com_ajuda: true }} />);
        expect(screen.getByText('0 pontos.')).toBeInTheDocument();
        expect(screen.getByText(/fora do ranking/)).toBeInTheDocument();
    });
});

describe('Rascunho por modo', () => {
    const t = { id: 'asm-1', versao: 1, code: 'MOV AX, 1' } as TarefaDoJogo;

    it('o Normal mantém a chave de sempre; Fácil e Difícil têm a sua', () => {
        expect(chaveDoRascunho(t, 'normal')).toBe('hello:codigo:asm-1:v1');
        expect(chaveDoRascunho(t, 'facil')).toBe('hello:codigo:asm-1:v1:facil');
        expect(chaveDoRascunho(t, 'dificil')).not.toBe(chaveDoRascunho(t, 'facil'));
    });

    it('vencer uma etapa não troca a chave: o código inicial novo não esconde o que o jogador escreveu', () => {
        expect(chaveDoRascunho({ ...t, code: '; esqueleto da etapa 2' }, 'facil')).toBe(chaveDoRascunho(t, 'facil'));
        expect(chaveDoRascunho({ ...t, code: '' }, 'dificil')).toBe(chaveDoRascunho(t, 'dificil'));
    });
});

describe('espera do guia', () => {
    it('não deixa a tela vazia enquanto carrega', async () => {
        let resolver: (g: Guia) => void = () => undefined;
        const buscar = vi.fn(() => new Promise<Guia>((r) => (resolver = r)));
        render(<GuiaDaLinguagem linguagem="asm" tarefa="asm-1" abertoPorPadrao buscar={buscar} />);
        expect(screen.getByRole('status')).toHaveTextContent('Abrindo o guia');
        await act(async () => resolver(guia));
        await waitFor(() => expect(screen.getByText('Assembly em 10 minutos')).toBeInTheDocument());
    });
});
