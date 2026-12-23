import type { MaquinaC } from '../maquina';

/** Falha de teste com mensagem para o jogador. */
export class Reprovado extends Error {}

export function esperar(cond: boolean, msg: string): void {
    if (!cond) throw new Reprovado(msg);
}

export function igual<T>(obtido: T, esperado: T, o_que: string): void {
    if (obtido !== esperado) throw new Reprovado(`${o_que}: esperado ${String(esperado)}, veio ${String(obtido)}`);
}

export interface TesteC {
    id: string;
    rodar: (m: MaquinaC) => void;
}

/** Linhas da saída, sem a última vazia. */
export function linhasDe(saida: string): string[] {
    return saida === '' ? [] : saida.replace(/\n$/, '').split('\n');
}

export function igualLinhas(m: MaquinaC, esperado: string[], o_que = 'saída'): void {
    const obtido = linhasDe(m.saida());
    if (obtido.length !== esperado.length || obtido.some((l, i) => l !== esperado[i])) {
        const mostra = (l: string[]) => (l.length === 0 ? '(nada)' : l.length > 4 ? `${l.slice(0, 4).join(' | ')} … (${l.length} linhas)` : l.join(' | '));
        throw new Reprovado(`${o_que} diferente do gabarito: esperado ${mostra(esperado)}; veio ${mostra(obtido)}`);
    }
}

export function vetorDeInts(m: MaquinaC, valores: number[]): number {
    const a = m.rt.reservarDoTeste(Math.max(valores.length * 4, 4));
    valores.forEach((v, i) => m.rt.S32(a + i * 4, v));
    return a;
}

/** Os pares a + b = alvo, valores distintos por par, a <= b, em ordem crescente de a. */
export function gabaritoDePares(valores: number[], alvo: number): Array<[number, number]> {
    const conjunto = new Set(valores);
    const saida: Array<[number, number]> = [];
    for (const a of [...conjunto].sort((x, y) => x - y)) {
        const b = alvo - a;
        if (a < b && conjunto.has(b)) saida.push([a, b]);
        else if (a === b && valores.filter((x) => x === a).length >= 2) saida.push([a, b]);
    }
    return saida;
}

export function agora(): number {
    return performance.now();
}
