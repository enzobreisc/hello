import type { MaquinaC } from '../maquina';
import type { TesteC } from './apoio';
import { agora, esperar, igual } from './apoio';

/** struct no { char *nome; struct no *prox; }: cada nó e cada nome vêm do monte, como se fossem do malloc. */
function lista(m: MaquinaC, nomes: Array<string | null>): number[] {
    const nos = nomes.map((nome) => {
        const no = m.rt.alocarDoTeste(8);
        m.rt.S32(no, nome === null ? 0 : m.rt.textoNoMonte(nome));
        return no;
    });
    nos.forEach((no, i) => m.rt.S32(no + 4, i + 1 < nos.length ? nos[i + 1] : 0));
    return nos;
}

function nomesDe(m: MaquinaC, cab: number): string[] {
    const out: string[] = [];
    for (let p = cab; p !== 0; p = m.rt.L32(p + 4)) out.push(m.rt.lerString(m.rt.L32(p)));
    return out;
}

function cabeca(m: MaquinaC, nos: number[]): number {
    const c = m.rt.reservarDoTeste(4);
    m.rt.S32(c, nos[0] ?? 0);
    return c;
}

export const c4: TesteC[] = [
    {
        id: 'c-4-e1-t1',
        rodar(m) {
            const nos = lista(m, ['a', 'b', 'c']);
            m.chamar('limpar', nos[0]);
        },
    },
    {
        id: 'c-4-e1-t2',
        rodar(m) {
            const nos = lista(m, ['ana', 'bia', 'caio']);
            m.chamar('limpar', nos[0]);
            igual(m.rt.vivos, 0, 'blocos vivos (3 nós + 3 nomes; sobraram)');
        },
    },
    {
        id: 'c-4-e1-t3',
        rodar(m) {
            const nos = lista(m, ['ana', 'bia', 'caio']);
            m.rt.zerarContadores();
            m.chamar('limpar', nos[0]);
            igual(m.rt.chamadas.free, 6, 'chamadas a free (3 nós + 3 nomes)');
        },
    },
    {
        id: 'c-4-e2-t1',
        rodar(m) {
            m.rt.zerarContadores();
            m.chamar('limpar', 0);
            igual(m.rt.chamadas.free + m.rt.chamadas.freeNulo, 0, 'chamadas a free');
        },
    },
    {
        id: 'c-4-e2-t2',
        rodar(m) {
            const nos = lista(m, ['a', null, 'c']);
            m.chamar('limpar', nos[0]);
            igual(m.rt.vivos, 0, 'blocos vivos');
        },
    },
    {
        id: 'c-4-e2-t3',
        rodar(m) {
            const nos = lista(m, Array.from({ length: 100000 }, (_, i) => `n${i % 10}`));
            const t0 = agora();
            m.chamar('limpar', nos[0]);
            const ms = agora() - t0;
            igual(m.rt.vivos, 0, 'blocos vivos');
            esperar(ms < 1000, `levou ${Math.round(ms)} ms; o limite é 1000 ms`);
        },
    },
    {
        id: 'c-4-e3-t1',
        rodar(m) {
            const nos = lista(m, ['a', 'b', 'c']);
            const cab = cabeca(m, nos);
            m.rt.zerarContadores();
            m.chamar('limpar_seguro', cab);
            m.chamar('limpar_seguro', cab);
            igual(m.rt.L32(cab), 0, 'cabeça depois de limpar_seguro');
            igual(m.rt.chamadas.free, 6, 'chamadas a free no total');
            igual(m.rt.vivos, 0, 'blocos vivos');
        },
    },
    {
        id: 'c-4-e3-t2',
        rodar(m) {
            const nos = lista(m, ['a', 'b', 'c']);
            const cab = cabeca(m, nos);
            const nome = (s: string) => m.rt.guardarTexto(Array.from(new TextEncoder().encode(s)));
            igual(m.chamar('remover', cab, nome('b')), 1, 'remover("b") devolveu');
            igual(nomesDe(m, m.rt.L32(cab)).join(','), 'a,c', 'lista depois de remover b');
            igual(m.chamar('remover', cab, nome('a')), 1, 'remover("a") devolveu');
            igual(nomesDe(m, m.rt.L32(cab)).join(','), 'c', 'lista depois de remover a');
            igual(m.chamar('remover', cab, nome('c')), 1, 'remover("c") devolveu');
            igual(m.rt.L32(cab), 0, 'cabeça no fim');
            igual(m.rt.vivos, 0, 'blocos vivos no fim');
        },
    },
    {
        id: 'c-4-e3-t3',
        rodar(m) {
            const nos = lista(m, ['a', 'b']);
            const cab = cabeca(m, nos);
            m.rt.zerarContadores();
            igual(m.chamar('remover', cab, m.rt.guardarTexto([122, 122])), 0, 'remover("zz") devolveu');
            igual(nomesDe(m, m.rt.L32(cab)).join(','), 'a,b', 'lista (devia ficar intacta)');
            igual(m.rt.chamadas.free, 0, 'chamadas a free');
        },
    },
];
