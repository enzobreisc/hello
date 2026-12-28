import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Palco, PalcoProps } from '../cutscenes/palco';
import CenaDeRoteiro from './CenaDeRoteiro';
import type { CenaDeRoteiroProps } from './CenaDeRoteiro';
import { roteiroDeExemplo } from './testes/roteiro-exemplo';

const MS_POR_LETRA = 18;

/** Palco falso: guarda as props que recebe e deixa o teste decidir quando a ida termina. */
function palcoEspiao() {
    const recebidas: PalcoProps[] = [];
    const Espiao: Palco = (props) => {
        recebidas.push(props);
        return <div data-testid="palco-espiao" data-cena={props.cena} />;
    };
    const ultima = () => recebidas[recebidas.length - 1];
    return { Espiao, recebidas, ultima };
}

function montar(props: Partial<CenaDeRoteiroProps> = {}) {
    const onFim = vi.fn();
    const espiao = palcoEspiao();
    const resultado = render(
        <CenaDeRoteiro
            roteiro={roteiroDeExemplo()}
            palco={espiao.Espiao}
            reduzirMovimento={false}
            salvarProgresso={false}
            onFim={onFim}
            {...props}
        />,
    );
    return { onFim, ...espiao, ...resultado };
}

const tocar = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const apertar = (tecla: string) => fireEvent.keyDown(document.body, { key: tecla });
const texto = () => screen.queryByTestId('dialogo-texto')?.textContent;
const passar = () => {
    apertar('Enter');
    apertar('Enter');
};

/** Do início até a última fala da saída (réplica 'ra'), escolhendo a opção 1. */
function jogarAteOFimDaSaida() {
    passar();
    passar();
    tocar(MS_POR_LETRA * 40);
    apertar('1');
}

beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('{}'))));
    window.sessionStorage.clear();
});
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('sequência saída → ida → chegada → cartões', () => {
    it('começa na saída e emite o evento de palco do primeiro nó', () => {
        const { ultima } = montar();

        expect(ultima().cena).toBe('saida');
        expect(ultima().evento).toMatchObject({ no: 's1', cena: 'saida', falante: 'narracao' });
    });

    it('na ida mostra só o palco, que decide quando ela acaba', () => {
        const { ultima, onFim } = montar();
        jogarAteOFimDaSaida();
        apertar('Enter'); // completa "Anotado, com carinho." (a réplica)
        apertar('Enter'); // avança: a próxima cena é a chegada

        expect(ultima().cena).toBe('ida');
        expect(ultima().evento).toBeNull();
        expect(screen.queryByTestId('dialogo-texto')).not.toBeInTheDocument();
        expect(screen.getByTestId('palco-espiao')).toHaveAttribute('data-cena', 'ida');

        // Teclado e tempo não adiantam: só o palco encerra a ida.
        apertar('Enter');
        tocar(60_000);
        expect(ultima().cena).toBe('ida');

        act(() => ultima().onIdaFim());
        expect(ultima().cena).toBe('chegada');
        expect(ultima().evento).toMatchObject({ no: 'c1', cena: 'chegada', falante: 'hello' });
        tocar(MS_POR_LETRA * 40);
        expect(texto()).toBe('memória: 640k.');
        expect(onFim).not.toHaveBeenCalled();
    });

    it('um palco que chama onIdaFim duas vezes não pula a chegada', () => {
        const { ultima } = montar();
        jogarAteOFimDaSaida();
        passar();

        const onIdaFim = ultima().onIdaFim;
        act(() => onIdaFim());
        act(() => onIdaFim());

        expect(ultima().cena).toBe('chegada');
        expect(ultima().evento?.no).toBe('c1');
    });

    it('emite um evento por nó (sem repetir) e vai de chegada a cartões até o fim', () => {
        const { ultima, recebidas, onFim } = montar({ rotuloFinal: 'Começar C' });
        jogarAteOFimDaSaida();
        passar();
        act(() => ultima().onIdaFim());

        passar(); // c1 → q1
        expect(ultima().cena).toBe('cartoes');
        expect(ultima().evento).toMatchObject({ no: 'q1', cena: 'cartoes' });
        expect(screen.getByRole('complementary', { name: /Quem foi/ })).toBeInTheDocument();

        passar(); // q1 → fim
        apertar('Enter'); // completa a última fala
        expect(screen.getByRole('button', { name: /Começar C/ })).toBeInTheDocument();
        apertar('Enter'); // passa do último nó
        expect(onFim).toHaveBeenCalledTimes(1);

        const nosEmitidos = recebidas
            .map((p) => p.evento?.no)
            .filter((n): n is string => Boolean(n))
            .filter((n, i, todos) => n !== todos[i - 1]);
        expect(nosEmitidos).toEqual(['s1', 's2', 'esc', 'ra', 'c1', 'q1', 'fim']);
    });

    it('com movimento reduzido o palco provisório pula a ida sozinho', () => {
        montar({ palco: undefined, reduzirMovimento: true });

        // Cada Enter já avança, porque a fala aparece inteira.
        apertar('Enter'); // s1 → s2
        apertar('Enter'); // s2 → esc
        apertar('1');
        apertar('Enter'); // ra → c1 (cruza para a chegada e a ida acontece e termina no mesmo instante)

        expect(screen.getByTestId('dialogo-texto')).toHaveTextContent('memória: 640k.');
    });

    it('com a ida em movimento, o palco provisório tem o botão "Pular viagem"', () => {
        montar({ palco: undefined });
        jogarAteOFimDaSaida();
        passar();

        expect(screen.getByLabelText('Viagem de 1985 a 1989')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Pular viagem' }));
        tocar(MS_POR_LETRA * 40);
        expect(texto()).toBe('memória: 640k.');
    });

    it('o palco provisório termina a ida sozinho depois de uns segundos', () => {
        montar({ palco: undefined });
        jogarAteOFimDaSaida();
        passar();
        expect(screen.queryByTestId('dialogo-texto')).not.toBeInTheDocument();

        tocar(4000);
        tocar(MS_POR_LETRA * 40);
        expect(texto()).toBe('memória: 640k.');
    });

    it('o Final não tem ida: a chegada vem logo depois da saída', () => {
        const { ultima } = montar({ semIda: true });
        jogarAteOFimDaSaida();
        passar();

        expect(ultima().cena).toBe('chegada');
    });

    it('na ida o "Pular tudo" some e o Esc não encerra o diálogo (quem pula a ida é a animação)', () => {
        const { onFim } = montar();
        jogarAteOFimDaSaida();
        passar();

        expect(screen.queryByRole('button', { name: 'Pular tudo' })).not.toBeInTheDocument();
        fireEvent.keyDown(window, { key: 'Escape' });
        expect(onFim).not.toHaveBeenCalled();
    });
});

describe('retomar', () => {
    it('volta para o nó salvo, na cena certa e sem refazer a ida', () => {
        const { ultima } = montar({ progresso: { no: 'c1', escolhas: [{ no: 'esc', indice: 0 }], concluido: false } });

        expect(ultima().cena).toBe('chegada');
        expect(ultima().evento?.no).toBe('c1');
        tocar(MS_POR_LETRA * 40);
        expect(texto()).toBe('memória: 640k.');
    });

    it('quem já concluiu rejoga do começo', () => {
        const { ultima } = montar({ progresso: { no: 'fim', escolhas: [], concluido: true } });

        expect(ultima().evento?.no).toBe('s1');
    });

    it('um progresso que não casa com o roteiro volta ao início', () => {
        const { ultima } = montar({ progresso: { no: 'c1', escolhas: [], concluido: false } });

        expect(ultima().evento?.no).toBe('s1');
    });
});

describe('gravar o progresso', () => {
    const chamadas = () => vi.mocked(fetch).mock.calls;
    const corpo = (i: number) => JSON.parse(String(chamadas()[i][1]?.body));

    it('manda a escolha na hora, com o estado inteiro', () => {
        montar({ salvarProgresso: true });
        passar();
        passar();
        tocar(MS_POR_LETRA * 40);
        expect(chamadas()).toHaveLength(0); // andar pelos nós não grava nada ainda

        apertar('2');

        expect(chamadas()).toHaveLength(1);
        const [url, opcoes] = chamadas()[0];
        expect(url).toBe('/roteiros/viagem1/progresso');
        expect(opcoes?.method).toBe('POST');
        expect(corpo(0)).toEqual({ no: 'rb', escolhas: [{ no: 'esc', indice: 1 }], concluido: false });
    });

    it('junta o avanço comum numa gravação só, depois de uma espera', () => {
        montar({ salvarProgresso: true });
        passar();
        passar();
        expect(chamadas()).toHaveLength(0);

        tocar(1300);
        expect(chamadas()).toHaveLength(1);
        expect(corpo(0)).toMatchObject({ no: 'esc', escolhas: [] });
    });

    it('grava o fim como concluído, também ao pular', () => {
        const { onFim } = montar({ salvarProgresso: true });
        fireEvent.click(screen.getByRole('button', { name: 'Pular tudo' }));

        expect(onFim).toHaveBeenCalledTimes(1);
        expect(chamadas()).toHaveLength(1);
        expect(corpo(0)).toEqual({ no: 's1', escolhas: [], concluido: true });
    });

    it('sem jogador não grava nada', () => {
        montar({ salvarProgresso: false });
        passar();
        apertar('Enter');
        fireEvent.click(screen.getByRole('button', { name: 'Pular tudo' }));
        tocar(5000);

        expect(chamadas()).toHaveLength(0);
    });
});

describe('visitante recarrega a página', () => {
    const chamadas = () => vi.mocked(fetch).mock.calls;

    it('volta ao quadro onde parou, com as escolhas, e não grava nada no servidor', () => {
        const antes = montar();
        passar();
        passar(); // s1 → s2 → esc
        antes.unmount();

        const depois = montar();
        expect(depois.ultima().evento).toMatchObject({ no: 'esc' });
        expect(chamadas()).toHaveLength(0);
    });

    it('depois de concluir, a próxima visita começa do zero', () => {
        montar();
        passar();
        fireEvent.click(screen.getByRole('button', { name: 'Pular tudo' }));
        cleanup();

        const outra = montar();
        expect(outra.ultima().evento).toMatchObject({ no: 's1' });
    });
});
