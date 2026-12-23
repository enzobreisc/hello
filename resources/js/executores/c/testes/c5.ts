import type { MaquinaC } from '../maquina';
import type { TesteC } from './apoio';
import { agora, esperar, gabaritoDePares, igual, igualLinhas } from './apoio';

const texto = (m: MaquinaC, s: string) => m.rt.guardarTexto(Array.from(new TextEncoder().encode(s)));

function apurar(m: MaquinaC, s: string, alvo: number): void {
    m.rt.limparSaida();
    m.rt.zerarContadores();
    m.chamar('apurar', texto(m, s), alvo);
}

/** A apuração imprime os pares do fim para o começo (a lista é invertida). */
const esperadoDe = (valores: number[], alvo: number) => gabaritoDePares(valores, alvo).reverse().map(([a, b]) => `${a} + ${b}`);

export const c5: TesteC[] = [
    {
        id: 'c-5-e1-t1',
        rodar(m) {
            apurar(m, '5 9 1 7 3 5 1', 10);
            igualLinhas(m, ['5 + 5', '3 + 7', '1 + 9']);
        },
    },
    {
        id: 'c-5-e1-t2',
        rodar(m) {
            const v = m.rt.reservarDoTeste(12);
            m.rt.zerar(v, 12);
            igual(m.chamar('ler_urnas', texto(m, '5 9 1 7 3 5 1'), v), 7, 'ler_urnas devolveu');
            const dados = m.rt.L32(v);
            igual(Array.from({ length: 7 }, (_, i) => m.rt.L32(dados + i * 4)).join(' '), '5 9 1 7 3 5 1', 'valores lidos');
        },
    },
    {
        id: 'c-5-e1-t3',
        rodar(m) {
            apurar(m, '5 9 1 7 3 5 1', 10);
            igual(m.rt.vivos, 0, 'blocos vivos no fim (ficaram blocos sem free)');
        },
    },
    {
        id: 'c-5-e2-t1',
        rodar(m) {
            apurar(m, '', 10);
            igualLinhas(m, []);
            igual(m.rt.vivos, 0, 'blocos vivos');
        },
    },
    {
        id: 'c-5-e2-t2',
        rodar(m) {
            const v = m.rt.reservarDoTeste(12);
            m.rt.zerar(v, 12);
            igual(m.chamar('ler_urnas', texto(m, '7 x 3'), v), -1, 'ler_urnas devolveu (devia ser -1)');
            igual(m.rt.vivos, 0, 'blocos vivos depois de ler_urnas (devia liberar o vetor)');
            apurar(m, '7 x 3', 10);
            igualLinhas(m, ['urna invalida']);
            igual(m.rt.vivos, 0, 'blocos vivos');
        },
    },
    {
        id: 'c-5-e2-t3',
        rodar(m) {
            m.rt.zerarContadores();
            m.rt.falharNa('malloc', 2);
            apurar(m, '1 9 3 7 5 5', 10);
            igualLinhas(m, ['sem memoria']);
            igual(m.rt.vivos, 0, 'blocos vivos (o nó já criado tinha de ser liberado)');
        },
    },
    {
        id: 'c-5-e2-t4',
        rodar(m) {
            apurar(m, '5 5 5 5', 10);
            igualLinhas(m, ['5 + 5']);
        },
    },
    {
        id: 'c-5-e3-t1',
        rodar(m) {
            apurar(m, '2147483647 -2147483648 0 -1', -1);
            igualLinhas(m, ['-1 + 0', '-2147483648 + 2147483647']);
        },
    },
    {
        id: 'c-5-e3-t2',
        rodar(m) {
            let s = 12345;
            const valores = Array.from({ length: 100000 }, () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0), (s >>> 8) % 200000));
            const t0 = agora();
            apurar(m, valores.join(' '), 100000);
            const ms = agora() - t0;
            igualLinhas(m, esperadoDe(valores, 100000));
            igual(m.rt.vivos, 0, 'blocos vivos');
            esperar(ms < 1000, `levou ${Math.round(ms)} ms; o limite é 1000 ms`);
        },
    },
    {
        id: 'c-5-e3-t3',
        rodar(m) {
            const valores = Array.from({ length: 10000 }, (_, i) => (i * 7919) % 20011);
            const sep = [' ', '\t', '\n', '  \r\n '];
            const misto = valores.map((v, i) => String(v) + sep[i % 4]).join('');
            apurar(m, misto, 10000);
            const a = m.saida();
            apurar(m, valores.join(' '), 10000);
            esperar(a === m.saida(), 'o resultado mudou quando os separadores são tabs e quebras de linha');
            igualLinhas(m, esperadoDe(valores, 10000));
        },
    },
];
