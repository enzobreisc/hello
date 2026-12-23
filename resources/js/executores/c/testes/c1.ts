import type { MaquinaC } from '../maquina';
import type { TesteC } from './apoio';
import { agora, esperar, igual } from './apoio';

/** Vetor { int *v; int n, cap; } na memória do corretor. */
function novo(m: MaquinaC): number {
    const a = m.rt.reservarDoTeste(12);
    m.rt.zerar(a, 12);
    return a;
}
const v = (m: MaquinaC, a: number) => m.rt.L32(a);
const n = (m: MaquinaC, a: number) => m.rt.L32(a + 4);
const cap = (m: MaquinaC, a: number) => m.rt.L32(a + 8);
const item = (m: MaquinaC, a: number, i: number) => m.rt.L32(v(m, a) + i * 4);

function incluirN(m: MaquinaC, a: number, quantos: number, f = (i: number) => i + 1): void {
    for (let i = 0; i < quantos; i++) igual(m.chamar('incluir', a, f(i)), 1, `incluir(${f(i)}) devolveu`);
}

export const c1: TesteC[] = [
    {
        id: 'c-1-e1-t1',
        rodar(m) {
            const a = novo(m);
            [3, 1, 4, 1, 5].forEach((x) => igual(m.chamar('incluir', a, x), 1, `incluir(${x}) devolveu`));
            igual(n(m, a), 5, 'n');
            igual(cap(m, a), 8, 'capacidade (2, 4 e 8)');
            igual([0, 1, 2, 3, 4].map((i) => item(m, a, i)).join(','), '3,1,4,1,5', 'itens');
        },
    },
    {
        id: 'c-1-e1-t2',
        rodar(m) {
            const a = novo(m);
            incluirN(m, a, 100);
            igual(n(m, a), 100, 'n');
            igual(cap(m, a), 128, 'capacidade');
            for (let i = 0; i < 100; i++) igual(item(m, a, i), i + 1, `v[${i}]`);
        },
    },
    {
        id: 'c-1-e1-t3',
        rodar(m) {
            const a = novo(m);
            incluirN(m, a, 10000);
            igual(n(m, a), 10000, 'n');
            igual(cap(m, a), 16384, 'capacidade');
            let soma = 0;
            for (let i = 0; i < 10000; i++) soma += item(m, a, i);
            igual(soma, 50005000, 'soma dos valores');
        },
    },
    {
        id: 'c-1-e2-t1',
        rodar(m) {
            const a = novo(m);
            m.rt.falharNa('realloc', 1);
            igual(m.chamar('incluir', a, 7), 0, 'incluir devolveu (o realloc falhou)');
            igual(v(m, a), 0, 'v');
            igual(n(m, a), 0, 'n');
            igual(cap(m, a), 0, 'capacidade');
        },
    },
    {
        id: 'c-1-e2-t2',
        rodar(m) {
            const a = novo(m);
            incluirN(m, a, 4);
            const antes = v(m, a);
            m.rt.falharNa('realloc', m.rt.chamadas.realloc + 1);
            igual(m.chamar('incluir', a, 5), 0, 'incluir devolveu (o realloc falhou)');
            igual(n(m, a), 4, 'n');
            igual(cap(m, a), 4, 'capacidade');
            esperar(v(m, a) === antes, 'o ponteiro v mudou ou virou NULL: com p = realloc(p, ...) o bloco antigo se perde quando o realloc falha');
            igual([0, 1, 2, 3].map((i) => item(m, a, i)).join(','), '1,2,3,4', 'itens');
            igual(m.rt.vivos, 1, 'blocos vivos (o vetor antigo tem de continuar de pé)');
            igual(m.rt.chamadas.free, 0, 'chamadas a free');
        },
    },
    {
        id: 'c-1-e2-t3',
        rodar(m) {
            const a = novo(m);
            incluirN(m, a, 4);
            m.rt.falharNa('realloc', m.rt.chamadas.realloc + 1);
            igual(m.chamar('incluir', a, 5), 0, 'incluir devolveu na falha');
            igual(m.chamar('incluir', a, 99), 1, 'incluir devolveu depois da falha');
            igual(n(m, a), 5, 'n');
            igual(cap(m, a), 8, 'capacidade');
            igual(item(m, a, 4), 99, 'v[4]');
            igual(item(m, a, 0), 1, 'v[0]');
        },
    },
    {
        id: 'c-1-e3-t1',
        rodar(m) {
            const a = novo(m);
            m.rt.zerarContadores();
            incluirN(m, a, 100000);
            esperar(m.rt.chamadas.realloc <= 18, `${m.rt.chamadas.realloc} chamadas a realloc para 100.000 inclusões; o limite é 18 (dobre a capacidade em vez de somar 1)`);
            igual(n(m, a), 100000, 'n');
        },
    },
    {
        id: 'c-1-e3-t2',
        rodar(m) {
            const a = novo(m);
            incluirN(m, a, 10);
            m.chamar('liberar', a);
            igual(m.rt.vivos, 0, 'blocos vivos (vazamento)');
            igual(v(m, a), 0, 'v (deve ficar NULL)');
            igual(n(m, a), 0, 'n');
            igual(cap(m, a), 0, 'capacidade');
        },
    },
    {
        id: 'c-1-e3-t3',
        rodar(m) {
            const a = novo(m);
            incluirN(m, a, 100);
            const x = m.rt.reservarDoTeste(4);
            for (let i = 100; i > 20; i--) {
                igual(m.chamar('tirar_ultimo', a, x), 1, 'tirar_ultimo devolveu');
                igual(m.rt.L32(x), i, 'valor devolvido por tirar_ultimo');
            }
            igual(n(m, a), 20, 'n');
            igual(cap(m, a), 64, 'capacidade depois de encolher');
            for (let i = 0; i < 20; i++) igual(item(m, a, i), i + 1, `v[${i}]`);
        },
    },
    {
        id: 'c-1-e3-t4',
        rodar(m) {
            const a = novo(m);
            m.rt.S32(a, 0x20000);
            m.rt.S32(a + 4, 1 << 30);
            m.rt.S32(a + 8, 1 << 30);
            m.rt.zerarContadores();
            const t0 = agora();
            igual(m.chamar('incluir', a, 1), 0, 'incluir devolveu com o vetor gigante');
            void t0;
            igual(m.rt.chamadas.realloc, 0, 'chamadas a realloc (o tamanho gigante tem de ser recusado antes; em 32 bits, 2^30 inteiros de 4 bytes dão 0)');
        },
    },
];
