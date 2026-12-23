import type { MaquinaC } from '../maquina';
import type { TesteC } from './apoio';
import { agora, esperar, gabaritoDePares, igual, igualLinhas, vetorDeInts } from './apoio';

const fmt = (p: Array<[number, number]>) => p.map(([a, b]) => `${a} + ${b}`);

function rodar(m: MaquinaC, valores: number[], alvo: number): void {
    m.rt.limparSaida();
    const v = vetorDeInts(m, valores);
    m.chamar('pares', v, valores.length, alvo);
}

export const c2: TesteC[] = [
    {
        id: 'c-2-e1-t1',
        rodar(m) {
            rodar(m, [1, 1, 3, 5, 5, 7, 9], 10);
            igualLinhas(m, ['1 + 9', '3 + 7', '5 + 5']);
        },
    },
    {
        id: 'c-2-e1-t2',
        rodar(m) {
            rodar(m, [1, 1, 9, 9, 9], 10);
            igualLinhas(m, ['1 + 9']);
        },
    },
    {
        id: 'c-2-e1-t3',
        rodar(m) {
            rodar(m, [1, 2, 3], 10);
            igualLinhas(m, []);
        },
    },
    {
        id: 'c-2-e2-t1',
        rodar(m) {
            rodar(m, [], 10);
            igualLinhas(m, [], 'saída com n = 0');
            rodar(m, [5], 10);
            igualLinhas(m, [], 'saída com n = 1');
        },
    },
    {
        id: 'c-2-e2-t2',
        rodar(m) {
            rodar(m, [5, 5, 5, 5, 5], 10);
            igualLinhas(m, ['5 + 5']);
        },
    },
    {
        id: 'c-2-e2-t3',
        rodar(m) {
            rodar(m, [-3, 0, 0, 3, 10, 13], 10);
            igualLinhas(m, ['-3 + 13', '0 + 10']);
        },
    },
    {
        id: 'c-2-e3-t1',
        rodar(m) {
            rodar(m, [1, 2147483647], -2147483648);
            igualLinhas(m, [], 'saída (a soma de verdade, 2147483648, não é o alvo; em int ela dá a volta)');
        },
    },
    {
        id: 'c-2-e3-t2',
        rodar(m) {
            const valores = Array.from({ length: 100000 }, (_, i) => i);
            m.rt.limparSaida();
            const v = vetorDeInts(m, valores);
            m.rt.vigiar(v, v + 400000);
            m.chamar('pares', v, valores.length, 99999);
            const lidas = m.rt.leiturasVigiadas;
            igualLinhas(m, fmt(gabaritoDePares(valores, 99999)));
            esperar(lidas <= 100000, `${lidas} leituras de v[] para 100.000 itens; o limite é 100.000 (uma passada só, sem laços aninhados)`);
        },
    },
    {
        id: 'c-2-e3-t3',
        rodar(m) {
            const valores = Array.from({ length: 100000 }, (_, i) => i);
            m.rt.limparSaida();
            const v = vetorDeInts(m, valores);
            const t0 = agora();
            m.chamar('pares', v, valores.length, 99999);
            const ms = agora() - t0;
            esperar(ms < 1000, `levou ${Math.round(ms)} ms; o limite é 1000 ms`);
            igual(m.saida().split('\n').length - 1, 50000, 'linhas impressas');
        },
    },
];
