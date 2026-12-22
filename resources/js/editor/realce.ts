/** Realce de sintaxe do protótipo: só SQL (2005) tem cores por tipo; as outras épocas usam uma cor só. */

export type ClasseDeToken = 'comentario' | 'texto' | 'palavra' | 'numero' | 'funcao';

export interface Token {
    de: number;
    ate: number;
    classe: ClasseDeToken;
}

const PALAVRAS_SQL = new Set(
    (
        'select from where group by order having limit offset insert into values update set delete create table index unique on drop alter add column primary key foreign references ' +
        'constraint default not null and or in is like between join inner left right outer cross using as distinct union all case when then else end explain analyze begin commit rollback ' +
        'for with returning check serial integer int bigint smallint text varchar char boolean timestamp date numeric decimal desc asc if exists view cascade truncate lock share mode ' +
        'true false interval cast over partition rows only to'
    ).split(' '),
);

const FUNCOES_SQL = new Set(['count', 'sum', 'avg', 'min', 'max', 'now', 'coalesce', 'lower', 'upper', 'length', 'round', 'extract', 'date_trunc', 'concat', 'nullif', 'trim', 'substr', 'to_char']);

/** Uma linha de SQL em tokens. Strings de várias linhas não existem nas tarefas, então a linha basta. */
export function tokenizarSql(linha: string): Token[] {
    const saida: Token[] = [];
    const re = /(--.*$)|('(?:[^']|'')*'?)|(\b\d+(?:[.,]\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)/g;
    for (let m = re.exec(linha); m !== null; m = re.exec(linha)) {
        const de = m.index;
        const ate = de + m[0].length;
        if (m[1] !== undefined) {
            saida.push({ de, ate, classe: 'comentario' });
        } else if (m[2] !== undefined) {
            saida.push({ de, ate, classe: 'texto' });
        } else if (m[3] !== undefined) {
            saida.push({ de, ate, classe: 'numero' });
        } else {
            const p = m[4].toLowerCase();
            if (FUNCOES_SQL.has(p) && linha[ate] === '(') {
                saida.push({ de, ate, classe: 'funcao' });
            } else if (PALAVRAS_SQL.has(p)) {
                saida.push({ de, ate, classe: 'palavra' });
            }
        }
    }
    return saida;
}

/** Linhas de diff da fase de IA: `+` é adição, `-` é remoção. */
export function classeDeDiff(linha: string): 'adicao' | 'remocao' | null {
    if (linha.startsWith('+')) return 'adicao';
    if (linha.startsWith('-')) return 'remocao';
    return null;
}
