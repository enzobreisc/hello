import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Dialogo from './Dialogo';
import type { DialogoProps } from './Dialogo';
import { roteiroDeExemplo } from './testes/roteiro-exemplo';

const MS_POR_LETRA = 18;

function montar(props: Partial<DialogoProps> = {}) {
    const chamadas = {
        onFim: vi.fn(),
        onNo: vi.fn(),
        onProgresso: vi.fn(),
        onMudancaDeCena: vi.fn(),
    };
    const resultado = render(
        <Dialogo roteiro={roteiroDeExemplo()} reduzirMovimento={false} {...chamadas} {...props}>
            <div data-testid="palco" />
        </Dialogo>,
    );
    return { ...chamadas, ...resultado };
}

const texto = () => screen.getByTestId('dialogo-texto').textContent;
const tocar = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const apertar = (tecla: string) => fireEvent.keyDown(document.body, { key: tecla });
/** Completa a digitação e avança um nó. */
const passar = () => {
    apertar('Enter');
    apertar('Enter');
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('máquina de escrever e avanço', () => {
    it('escreve aos poucos, o clique completa e o próximo clique avança', () => {
        montar();
        const caixa = screen.getByTestId('dialogo-texto').closest('.dialogo-caixa')!;

        expect(texto()).toBe('');
        tocar(MS_POR_LETRA * 3);
        expect(texto()).toBe('Dez');

        fireEvent.click(caixa); // completa
        expect(texto()).toBe('Dezembro de 1985.');
        fireEvent.click(caixa); // avança
        expect(texto()).toBe('');
        tocar(MS_POR_LETRA * 40);
        expect(texto()).toBe('CINCO FATORIAL!!');
    });

    it('Enter, Espaço e seta para a direita fazem o mesmo, e o botão é o caminho do teclado', () => {
        montar();

        apertar('Enter');
        expect(texto()).toBe('Dezembro de 1985.');
        apertar(' ');
        tocar(MS_POR_LETRA * 40);
        expect(texto()).toBe('CINCO FATORIAL!!');
        apertar('ArrowRight'); // texto já completo: a seta avança para a pergunta
        expect(texto()).toBe('');
        apertar('ArrowRight'); // completa a pergunta
        expect(screen.getByRole('group', { name: 'Sua resposta' })).toBeInTheDocument();
    });

    it('o botão de avançar não dispara duas vezes (clique sobe até a caixa uma vez só)', () => {
        montar();
        fireEvent.click(screen.getByRole('button', { name: /Mostrar tudo/ }));
        expect(texto()).toBe('Dezembro de 1985.');
        fireEvent.click(screen.getByRole('button', { name: /Continuar/ }));
        tocar(MS_POR_LETRA * 2);
        expect(texto()).toBe('CI');
    });

    it('lê a fala inteira para o leitor de tela de uma vez, sem digitar', () => {
        montar();
        tocar(MS_POR_LETRA * 2);

        expect(screen.getByTestId('dialogo-texto')).toHaveAttribute('aria-hidden', 'true');
        expect(screen.getByRole('status')).toHaveTextContent('Dezembro de 1985.');
    });

    it('mostra o nome do falante, a didascália em itálico e o retrato só de personagem', () => {
        montar();
        expect(screen.queryByRole('img', { name: /^Hello,/ })).not.toBeInTheDocument(); // narração

        passar();
        const acao = screen.getByText('O cursor dá um pulinho.');
        expect(acao.tagName).toBe('EM');
        expect(screen.getByRole('img', { name: /^Hello,/ })).toBeInTheDocument();
        expect(screen.getAllByText('Hello').length).toBeGreaterThan(0);
    });

    it('chama onNo com o evento de palco de cada nó mostrado', () => {
        const { onNo } = montar();
        expect(onNo).toHaveBeenLastCalledWith({
            no: 's1', cena: 'saida', falante: 'narracao', emocao: 'neutro', acao: null, efeitos: [],
        });

        passar();
        expect(onNo).toHaveBeenLastCalledWith(
            expect.objectContaining({
                no: 's2',
                falante: 'hello',
                emocao: 'animado',
                acao: 'O cursor dá um pulinho.',
                efeitos: [
                    { tipo: 'interjeicao', valor: '!!' },
                    { tipo: 'tremer', valor: 'a tela toda' },
                ],
            }),
        );
        expect(onNo).toHaveBeenCalledTimes(2);
    });
});

describe('efeitos de nó', () => {
    it('aplica tremer na tela e mostra a interjeição grande', () => {
        const { container } = montar();
        passar();

        expect(container.querySelector('.dialogo-tela')).toHaveAttribute('data-tremer');
        expect(container.querySelector('.dialogo-interjeicao')).toHaveTextContent('!!');
    });

    it('com pausa, a fala só começa a ser digitada depois de um instante', () => {
        montar({ inicial: { no: 'rb', escolhas: [{ no: 'esc', indice: 1 }], concluido: false } });

        tocar(MS_POR_LETRA * 5);
        expect(texto()).toBe(''); // esperando a pausa
        tocar(700 - MS_POR_LETRA * 5);
        expect(texto()).toBe(''); // a pausa acabou agora, ainda sem letra
        tocar(MS_POR_LETRA * 5);
        expect(texto()).toHaveLength(5);
    });
});

describe('escolhas', () => {
    function ateAEscolha() {
        const m = montar();
        passar(); // s1 → s2
        passar(); // s2 → esc
        tocar(MS_POR_LETRA * 40);
        return m;
    }

    it('só aparecem com a pergunta completa, e o foco vai para a primeira', () => {
        montar({ inicial: { no: 'esc', escolhas: [], concluido: false } });
        expect(screen.queryByRole('group', { name: 'Sua resposta' })).not.toBeInTheDocument();

        tocar(MS_POR_LETRA * 40);
        const opcoes = within(screen.getByRole('group', { name: 'Sua resposta' })).getAllByRole('button');
        expect(opcoes).toHaveLength(2);
        expect(opcoes[0]).toHaveFocus();
    });

    it('com as opções na tela o botão "Continuar" some, para não parecer travado', () => {
        montar({ inicial: { no: 'esc', escolhas: [], concluido: false } });
        expect(screen.getByRole('button', { name: /Mostrar tudo/ })).toBeInTheDocument();

        tocar(MS_POR_LETRA * 40);
        expect(screen.getByRole('group', { name: 'Sua resposta' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Continuar/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Mostrar tudo/ })).not.toBeInTheDocument();
    });

    it('setas movem entre as opções, Enter escolhe e a réplica é a da opção', () => {
        const { onProgresso, onMudancaDeCena } = ateAEscolha();
        const opcoes = within(screen.getByRole('group', { name: 'Sua resposta' })).getAllByRole('button');

        apertar('ArrowDown');
        expect(opcoes[1]).toHaveFocus();
        apertar('ArrowDown');
        expect(opcoes[0]).toHaveFocus(); // volta ao começo
        apertar('ArrowUp');
        expect(opcoes[1]).toHaveFocus();

        // Enter num botão focado é o clique nativo.
        fireEvent.click(opcoes[1]);
        tocar(MS_POR_LETRA * 4 + 700);
        tocar(MS_POR_LETRA * 40);
        expect(texto()).toBe('Anotado, com louvor.');
        expect(onProgresso).toHaveBeenLastCalledWith({ no: 'rb', escolhas: [{ no: 'esc', indice: 1 }], concluido: false });
        expect(onMudancaDeCena).not.toHaveBeenCalled(); // réplica ainda é da saída
    });

    it('as teclas 1 a 3 escolhem direto', () => {
        ateAEscolha();
        apertar('1');
        tocar(MS_POR_LETRA * 40);
        expect(texto()).toBe('Anotado, com carinho.');
    });

    it('a resposta escolhida entra no histórico', () => {
        ateAEscolha();
        apertar('2');
        fireEvent.click(screen.getByRole('button', { name: 'Histórico das falas' }));

        const historico = screen.getByRole('region', { name: 'Histórico das falas' });
        expect(historico).toHaveTextContent('Dezembro de 1985.');
        expect(historico).toHaveTextContent('Você: Que eu sobrevivi ao LOOP.');

        apertar('Escape');
        expect(screen.queryByRole('region', { name: 'Histórico das falas' })).not.toBeInTheDocument();
    });

    it('depois de responder, "Voltar à pergunta" reabre a pergunta com as opções e desfaz a resposta', () => {
        const { onProgresso } = ateAEscolha();
        apertar('2');
        fireEvent.click(screen.getByRole('button', { name: /Voltar à pergunta/ }));

        // a pergunta digita de novo, e só depois as opções aparecem
        tocar(MS_POR_LETRA * 40);
        expect(screen.getByRole('group', { name: 'Sua resposta' })).toBeInTheDocument();
        expect(onProgresso).toHaveBeenLastCalledWith({ no: 'esc', escolhas: [], concluido: false });
    });

    it('"Voltar à pergunta" não aparece antes de haver uma resposta para desfazer', () => {
        montar();
        expect(screen.queryByRole('button', { name: /Voltar à pergunta/ })).not.toBeInTheDocument();
    });

    it('com o histórico aberto, Enter não avança o diálogo', () => {
        montar();
        fireEvent.click(screen.getByRole('button', { name: 'Histórico das falas' }));
        apertar('Enter');
        expect(texto()).toBe(''); // continua no começo: nada foi completado
    });
});

describe('cenas, cartões e fim', () => {
    it('avisa a mudança de cena antes de entrar na chegada e nos cartões', () => {
        const { onMudancaDeCena } = montar({ inicial: { no: 'ra', escolhas: [{ no: 'esc', indice: 0 }], concluido: false } });

        passar();
        expect(onMudancaDeCena).toHaveBeenCalledWith('saida', 'chegada');
        passar();
        expect(onMudancaDeCena).toHaveBeenCalledWith('chegada', 'cartoes');
    });

    it('mostra o cartão "Quem foi" com ilustração genérica e a fonte, nunca retrato', () => {
        montar({ inicial: { no: 'q1', escolhas: [{ no: 'esc', indice: 0 }], concluido: false } });

        const cartao = screen.getByRole('complementary', { name: 'Quem foi: Dennis M. Ritchie' });
        expect(cartao).toHaveAttribute('data-midia', 'pagina');
        expect(within(cartao).getByRole('link', { name: /nokia\.com/ })).toHaveAttribute('rel', 'noopener noreferrer');
        expect(within(cartao).queryByRole('img')).not.toBeInTheDocument(); // o desenho é aria-hidden
    });

    it('no último nó o botão ganha o rótulo final e o clique chama onFim uma vez', () => {
        const { onFim, onProgresso } = montar({
            inicial: { no: 'fim', escolhas: [{ no: 'esc', indice: 0 }], concluido: false },
            rotuloFinal: 'Começar C',
        });

        tocar(MS_POR_LETRA * 40);
        const botao = screen.getByRole('button', { name: /Começar C/ });
        fireEvent.click(botao);
        fireEvent.click(botao);
        apertar('Enter');

        expect(onFim).toHaveBeenCalledTimes(1);
        expect(onProgresso).toHaveBeenLastCalledWith(expect.objectContaining({ concluido: true }));
    });
});

describe('pular tudo', () => {
    it('termina o diálogo na hora, uma vez só, sem registrar escolhas que o jogador não fez', () => {
        const { onFim, onProgresso } = montar();

        const pular = screen.getByRole('button', { name: 'Pular tudo' });
        fireEvent.click(pular);

        expect(onFim).toHaveBeenCalledTimes(1);
        expect(onProgresso).toHaveBeenLastCalledWith({ no: 's1', escolhas: [], concluido: true });
        expect(pular).toBeDisabled();
    });

    it('funciona também no meio de uma escolha', () => {
        const { onFim } = montar({ inicial: { no: 'esc', escolhas: [], concluido: false } });
        tocar(MS_POR_LETRA * 40);

        fireEvent.click(screen.getByRole('button', { name: 'Pular tudo' }));
        expect(onFim).toHaveBeenCalledTimes(1);
    });
});

describe('movimento reduzido', () => {
    it('mostra a fala inteira de imediato, sem tremer, sem zoom e com a interjeição parada', () => {
        const { container } = montar({ reduzirMovimento: true });

        expect(texto()).toBe('Dezembro de 1985.');
        apertar('Enter'); // reduzido: a fala já está inteira, então o primeiro Enter avança

        expect(texto()).toBe('CINCO FATORIAL!!');
        const tela = container.querySelector('.dialogo-tela')!;
        expect(tela).not.toHaveAttribute('data-tremer');
        expect(tela).not.toHaveAttribute('data-zoom');
        expect(container.querySelector('.dialogo-piscar')).toBeNull();
        expect(container.querySelector('.dialogo-interjeicao')).toBeNull(); // sem a animação em tela cheia
        expect(container.querySelector('.dialogo-interjeicao-fixa')).toHaveTextContent('!!'); // mas a informação fica
    });

    it('não espera pausa nenhuma', () => {
        montar({ reduzirMovimento: true, inicial: { no: 'rb', escolhas: [{ no: 'esc', indice: 1 }], concluido: false } });
        expect(texto()).toBe('Anotado, com louvor.');
    });

    it('escolhas aparecem de imediato', () => {
        montar({ reduzirMovimento: true, inicial: { no: 'esc', escolhas: [], concluido: false } });
        expect(screen.getByRole('group', { name: 'Sua resposta' })).toBeInTheDocument();
    });
});

describe('oculto (viagem em curso)', () => {
    it('mostra só o palco: sem caixa de fala, sem eventos e sem digitar', () => {
        const { onNo } = montar({ oculto: true });

        expect(screen.getByTestId('palco')).toBeInTheDocument();
        expect(screen.queryByTestId('dialogo-texto')).not.toBeInTheDocument();
        expect(onNo).not.toHaveBeenCalled();
        apertar('Enter'); // teclado não avança escondido
        expect(onNo).not.toHaveBeenCalled();
    });
});

describe('dono único dos efeitos de tela', () => {
    const TODOS = () => ['tremer', 'piscar', 'zoom', 'interjeicao'] as const;

    it('o efeito que o palco cobre não é desenhado pelo motor (nem tremer, nem interjeição)', () => {
        const { container, onNo } = montar({ efeitosDoPalco: TODOS });
        passar();

        // o palco ainda recebe o evento com os efeitos, para desenhá-los ele mesmo
        expect(onNo).toHaveBeenLastCalledWith(expect.objectContaining({ efeitos: expect.arrayContaining([{ tipo: 'interjeicao', valor: '!!' }]) }));
        const tela = container.querySelector('.dialogo-tela')!;
        expect(tela).not.toHaveAttribute('data-tremer');
        expect(tela).not.toHaveAttribute('data-zoom');
        expect(container.querySelector('.dialogo-interjeicao')).toBeNull();
        expect(container.querySelector('.dialogo-interjeicao-fixa')).toBeNull();
    });

    it('no movimento reduzido o palco também fica com a interjeição: o motor não põe a versão parada', () => {
        const { container } = montar({ reduzirMovimento: true, efeitosDoPalco: TODOS });
        apertar('Enter');

        expect(texto()).toBe('CINCO FATORIAL!!');
        expect(container.querySelector('.dialogo-interjeicao')).toBeNull();
        expect(container.querySelector('.dialogo-interjeicao-fixa')).toBeNull();
    });

    it('cada efeito tem o seu dono: o que o palco não declara continua com o motor', () => {
        const { container } = montar({ efeitosDoPalco: () => ['interjeicao'] });
        passar();

        expect(container.querySelector('.dialogo-interjeicao')).toBeNull();
        expect(container.querySelector('.dialogo-tela')).toHaveAttribute('data-tremer');
    });

    it('H abre e fecha o histórico, e Esc pula tudo', () => {
        const { onFim } = montar();
        fireEvent.keyDown(window, { key: 'h' });
        expect(screen.getByRole('region', { name: 'Histórico das falas' })).toBeInTheDocument();
        fireEvent.keyDown(window, { key: 'Escape' });
        expect(screen.queryByRole('region', { name: 'Histórico das falas' })).not.toBeInTheDocument();
        expect(onFim).not.toHaveBeenCalled();
        fireEvent.keyDown(window, { key: 'Escape' });
        expect(onFim).toHaveBeenCalledTimes(1);
    });

    it('a cobertura vale por cena do nó', () => {
        const { container } = montar({ efeitosDoPalco: (cena) => (cena === 'saida' ? TODOS() : []) });
        passar();
        expect(container.querySelector('.dialogo-interjeicao')).toBeNull();

        const cenas: string[] = [];
        montar({ efeitosDoPalco: (cena) => (cenas.push(cena), []) });
        expect(cenas).toContain('saida');
    });

    it('há um só botão de som, nos controles do canto, que também fica visível durante a ida', () => {
        const { container, rerender } = montar();
        expect(screen.getAllByRole('button', { name: /^Som:/ })).toHaveLength(1);
        expect(container.querySelector('.dialogo-controles')).toContainElement(screen.getByRole('button', { name: /^Som:/ }));

        rerender(
            <Dialogo roteiro={roteiroDeExemplo()} reduzirMovimento={false} oculto onFim={vi.fn()}>
                <div data-testid="palco" />
            </Dialogo>,
        );
        expect(screen.getAllByRole('button', { name: /^Som:/ })).toHaveLength(1);
    });
});

describe('dicas de jargão', () => {
    const comTexto = (texto: string) => {
        const base = roteiroDeExemplo();
        return { ...base, id: 'abertura', nos: base.nos.map((n) => (n.id === 's1' ? { ...n, texto } : n)) };
    };

    it('a fala com CX mostra a dica depois de digitada, e a fala sem termo não mostra lista', () => {
        montar({ roteiro: comTexto('SE CX FOR ZERO, REPETE!!') });
        expect(screen.queryByRole('list', { name: 'Dicas de termos' })).not.toBeInTheDocument();
        tocar(MS_POR_LETRA * 40);
        expect(screen.getByRole('list', { name: 'Dicas de termos' })).toHaveTextContent('CX é o contador');
    });

    it('fora da abertura, o mesmo texto não ganha dicas', () => {
        const base = roteiroDeExemplo();
        montar({ roteiro: { ...base, id: 'c-1', nos: base.nos.map((n) => (n.id === 's1' ? { ...n, texto: 'SE CX FOR ZERO' } : n)) } });
        tocar(MS_POR_LETRA * 40);
        expect(screen.queryByRole('list', { name: 'Dicas de termos' })).not.toBeInTheDocument();
    });
});
