import type { MaquinaC } from '../maquina';
import type { TesteC } from './apoio';
import { agora, esperar, igual } from './apoio';

/** Lista struct no { int val; struct no *prox; } (8 bytes por nó), montada pelo corretor. */
function lista(m: MaquinaC, valores: number[]): { cab: number; nos: number[] } {
    const nos = valores.map(() => m.rt.reservarDoTeste(8));
    nos.forEach((no, i) => {
        m.rt.S32(no, valores[i]);
        m.rt.S32(no + 4, i + 1 < nos.length ? nos[i + 1] : 0);
    });
    return { cab: nos[0] ?? 0, nos };
}

function percorrer(m: MaquinaC, cab: number, limite = 2_000_000): number[] {
    const out: number[] = [];
    for (let p = cab; p !== 0; p = m.rt.L32(p + 4)) {
        out.push(m.rt.L32(p));
        if (out.length > limite) throw new Error('a lista tem um ciclo');
    }
    return out;
}

function enderecos(m: MaquinaC, cab: number): number[] {
    const out: number[] = [];
    for (let p = cab; p !== 0 && out.length < 2_000_000; p = m.rt.L32(p + 4)) out.push(p);
    return out;
}

export const c3: TesteC[] = [
    {
        id: 'c-3-e1-t1',
        rodar(m) {
            const { cab } = lista(m, [1, 2, 3]);
            const r = m.chamar('inverter', cab);
            igual(percorrer(m, r).join(' '), '3 2 1', 'lista invertida');
        },
    },
    {
        id: 'c-3-e1-t2',
        rodar(m) {
            const { cab, nos } = lista(m, [1, 2, 3]);
            m.rt.zerarContadores();
            const r = m.chamar('inverter', cab);
            igual(m.rt.chamadas.malloc + m.rt.chamadas.calloc + m.rt.chamadas.realloc, 0, 'chamadas a malloc (inverta os ponteiros, não copie os nós)');
            igual(enderecos(m, r).join(','), [...nos].reverse().join(','), 'endereços dos nós');
        },
    },
    {
        id: 'c-3-e1-t3',
        rodar(m) {
            const { cab, nos } = lista(m, [1, 2, 3]);
            const r = m.chamar('inverter', cab);
            esperar(r === nos[2], 'a cabeça devia ser o nó de valor 3');
            igual(m.rt.L32(nos[0] + 4), 0, 'o nó de valor 1 devia apontar para NULL; prox');
        },
    },
    {
        id: 'c-3-e2-t1',
        rodar(m) {
            igual(m.chamar('inverter', 0), 0, 'inverter(NULL) devolveu');
        },
    },
    {
        id: 'c-3-e2-t2',
        rodar(m) {
            const { cab } = lista(m, [7]);
            const r = m.chamar('inverter', cab);
            esperar(r === cab, 'devia devolver o mesmo nó');
            igual(m.rt.L32(r + 4), 0, 'prox');
        },
    },
    {
        id: 'c-3-e2-t3',
        rodar(m) {
            const { cab, nos } = lista(m, [1, 2]);
            const r = m.chamar('inverter', cab);
            igual(percorrer(m, r).join(' '), '2 1', 'lista invertida');
            igual(m.rt.L32(nos[0] + 4), 0, 'prox do nó 1');
        },
    },
    {
        id: 'c-3-e3-t1',
        rodar(m) {
            const N = 1_000_000;
            const { cab, nos } = lista(m, Array.from({ length: N }, (_, i) => i));
            const t0 = agora();
            const r = m.chamar('inverter', cab);
            const ms = agora() - t0;
            esperar(r === nos[N - 1], 'a cabeça devia ser o último nó');
            esperar(ms < 1000, `levou ${Math.round(ms)} ms; o limite é 1000 ms`);
            igual(m.rt.L32(nos[0] + 4), 0, 'prox do primeiro nó');
        },
    },
    {
        id: 'c-3-e3-t2',
        rodar(m) {
            const { cab, nos } = lista(m, [1, 2, 3]);
            m.rt.S32(nos[2] + 4, nos[1]);
            igual(m.chamar('inverter', cab), 0, 'inverter numa lista com ciclo devolveu');
            igual([m.rt.L32(nos[0] + 4), m.rt.L32(nos[1] + 4), m.rt.L32(nos[2] + 4)].join(','), [nos[1], nos[2], nos[1]].join(','), 'ponteiros prox (nada podia mudar)');
        },
    },
    {
        id: 'c-3-e3-t3',
        rodar(m) {
            const { cab, nos } = lista(m, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
            const r = m.chamar('inverter', m.chamar('inverter', cab));
            igual(enderecos(m, r).join(','), nos.join(','), 'endereços depois de inverter duas vezes');
            igual(percorrer(m, r).join(' '), '1 2 3 4 5 6 7 8 9 10', 'valores');
        },
    },
];
