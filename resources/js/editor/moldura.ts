/**
 * A moldura do EDLIN (Assembly, 1985): o código chega com `A>EDLIN HELLO.ASM`, `*L`, o número de cada linha
 * e `*E` / `A>_` no fim. O montador do servidor aceita essa moldura e também o texto cru, mas quem programa
 * só deve ver e editar o código: a moldura fica fora do texto e os números moram no gutter do editor.
 */

const CABECALHO = /^\s*[A-Za-z]>\s*EDLIN\b/i;
const LINHA_NUMERADA = /^\s*(\d+):[*\s]?(.*)$/;
const COMANDO = /^\s*(?:[A-Za-z]>|\*[A-Za-z]?\s*$)/;

export interface CodigoSemMoldura {
    /** Só o código, uma linha do editor por linha de código. */
    texto: string;
    /** Quantas linhas da moldura vinham antes da primeira linha de código (o `hl` do JSON conta com elas). */
    desvio: number;
    /** O nome que vinha no cabeçalho (`HELLO.ASM`). */
    arquivo: string;
}

/** Tira a moldura do EDLIN. Texto que já é cru passa como está, então a função é idempotente. */
export function desemoldurar(codigo: string): CodigoSemMoldura {
    const linhas = codigo.split('\n');
    const cabecalho = CABECALHO.exec(linhas[0] ?? '');
    if (cabecalho === null && !linhas.some((l) => LINHA_NUMERADA.test(l))) {
        return { texto: codigo, desvio: 0, arquivo: 'HELLO.ASM' };
    }
    const arquivo = /EDLIN\s+(\S+)/i.exec(linhas[0] ?? '')?.[1] ?? 'HELLO.ASM';
    let desvio = 0;
    const corpo: string[] = [];
    for (const [i, linha] of linhas.entries()) {
        const numerada = LINHA_NUMERADA.exec(linha);
        if (numerada !== null) {
            corpo.push(numerada[2]);
        } else if (COMANDO.test(linha)) {
            if (corpo.length === 0) desvio = i + 1;
        } else {
            corpo.push(linha);
        }
    }
    return { texto: corpo.join('\n'), desvio, arquivo };
}

/** Põe a moldura de volta: o servidor recebe o mesmo formato de sempre, já com os números certos. */
export function emoldurar(texto: string, arquivo = 'HELLO.ASM'): string {
    const linhas = texto.split('\n').map((l, i) => `${String(i + 1).padStart(8, ' ')}:${i === 0 ? '*' : ' '}${l}`);
    return [`A>EDLIN ${arquivo}`, '*L', ...linhas, '*E', 'A>_'].join('\n');
}
