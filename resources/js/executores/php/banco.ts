import type { Banco, SqlJs } from 'sql.js';

/** Texto (cada caractere é um byte, como o PHP enxerga) para o texto de verdade, em ISO-8859-1. */
export function deLatin1(bin: string): string {
    return bin;
}
/** Texto de verdade para os bytes ISO-8859-1 (o que não cabe vira '?'). */
export function paraLatin1(s: string): string {
    let o = '';
    for (const ch of s) {
        const c = ch.codePointAt(0) as number;
        o += c <= 255 ? String.fromCharCode(c) : '?';
    }
    return o;
}
const b64 = (bin: string) => btoa(bin);
const deB64 = (s: string) => atob(s);

/** Lê um literal de texto do MySQL (aspas simples ou duplas, com \\ e aspa dobrada) a partir de `i`. */
export function lerLiteralMySql(sql: string, i: number): { valor: string; fim: number } | null {
    const q = sql[i];
    if (q !== "'" && q !== '"') return null;
    let valor = '';
    let j = i + 1;
    const esc: Record<string, string> = { n: '\n', r: '\r', t: '\t', '0': '\0', Z: '\x1a', b: '\b' };
    while (j < sql.length) {
        const c = sql[j];
        if (c === '\\' && j + 1 < sql.length) {
            const n = sql[j + 1];
            valor += esc[n] ?? n;
            j += 2;
        } else if (c === q && sql[j + 1] === q) {
            valor += q;
            j += 2;
        } else if (c === q) {
            return { valor, fim: j + 1 };
        } else {
            valor += c;
            j++;
        }
    }
    return null; // literal sem fechar
}

/**
 * Traduz o SQL de 2000 (MySQL 3: aspas escapadas com barra, um comando por chamada) para o SQLite do banco de
 * mentira, e divide em comandos. `null` no lugar de um comando = erro de sintaxe, com o trecho perto do erro.
 */
export function comandosDe(sql: string): { comandos: string[]; erroPerto: string | null } {
    const out: string[] = [];
    let atual = '';
    let i = 0;
    while (i < sql.length) {
        const c = sql[i];
        if (c === "'" || c === '"') {
            const l = lerLiteralMySql(sql, i);
            if (!l) return { comandos: out, erroPerto: sql.slice(i) };
            atual += "'" + l.valor.replace(/'/g, "''") + "'";
            i = l.fim;
        } else if (c === '`') {
            const f = sql.indexOf('`', i + 1);
            if (f < 0) return { comandos: out, erroPerto: sql.slice(i) };
            atual += '"' + sql.slice(i + 1, f) + '"';
            i = f + 1;
        } else if (c === '-' && sql[i + 1] === '-' && /\s/.test(sql[i + 2] ?? ' ')) {
            while (i < sql.length && sql[i] !== '\n') i++;
        } else if (c === '#') {
            while (i < sql.length && sql[i] !== '\n') i++;
        } else if (c === '/' && sql[i + 1] === '*') {
            const f = sql.indexOf('*/', i + 2);
            i = f < 0 ? sql.length : f + 2;
        } else if (c === ';') {
            out.push(atual);
            atual = '';
            i++;
        } else {
            atual += c;
            i++;
        }
    }
    out.push(atual);
    return { comandos: out.map((x) => x.trim()).filter((x) => x !== ''), erroPerto: null };
}

const ESQUEMA = `
CREATE TABLE visitas (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT, recado TEXT);
CREATE TABLE pedidos (numero INTEGER, cliente TEXT, total TEXT, cliente_id INTEGER);
CREATE TABLE usuarios (id INTEGER PRIMARY KEY, login TEXT, hash TEXT);
CREATE TABLE falhas (login TEXT, em INTEGER);
`;

/** O banco de mentira de uma execução: SQLite em memória por trás das funções mysql_* do prelúdio. */
export class BancoSql {
    private readonly db: Banco;
    /** Simula o banco fora do ar (php-4-e3-t3). */
    falhar = false;
    /** Todos os comandos que chegaram (do jogador e do jogo). */
    comandos: string[] = [];

    constructor(SQL: SqlJs) {
        this.db = new SQL.Database();
        this.db.run(ESQUEMA);
    }

    fechar(): void {
        this.db.close();
    }

    run(sql: string): void {
        this.db.run(sql);
    }

    /** Consulta para o corretor conferir o que ficou gravado. */
    linhas(sql: string): unknown[][] {
        return this.db.exec(sql)[0]?.values ?? [];
    }

    /** Chamado pelo PHP (vrzno_eval): recebe o SQL em base64 de bytes ISO-8859-1 e devolve JSON em texto. */
    executar(sqlB64: string, interno: boolean): string {
        const sql = deLatin1(deB64(sqlB64));
        if (!interno) this.comandos.push(sql);
        const erroSintaxe = (perto: string) => ({
            ok: false,
            erro: `You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '${perto.slice(0, 40)}' at line 1`,
        });
        if (this.falhar && !interno) return JSON.stringify({ ok: false, erro: 'MySQL server has gone away' });
        const { comandos: cmds, erroPerto } = comandosDe(sql);
        if (erroPerto !== null) return JSON.stringify(erroSintaxe(erroPerto));
        if (cmds.length !== 1) return JSON.stringify(erroSintaxe(cmds.length === 0 ? '' : cmds[1]));
        try {
            const r = this.db.exec(cmds[0]);
            if (r.length === 0) {
                const afetadas = this.db.getRowsModified();
                const id = Number((this.db.exec('SELECT last_insert_rowid()')[0]?.values[0] ?? [0])[0]);
                const ehSelect = /^\s*select/i.test(cmds[0]);
                return JSON.stringify({ ok: true, cols: ehSelect ? ['x'] : [], rows: [], afetadas, id });
            }
            const { columns, values } = r[0];
            const rows = values.map((l) => l.map((v) => (v === null ? null : b64(paraLatin1(typeof v === 'string' ? v : v instanceof Uint8Array ? String.fromCharCode(...v) : String(v))))));
            return JSON.stringify({ ok: true, cols: columns, rows, afetadas: 0, id: 0 });
        } catch (e) {
            const m = (e as Error).message;
            const t = /no such table: (\w+)/.exec(m);
            if (t) return JSON.stringify({ ok: false, erro: `Table 'hello.${t[1]}' doesn't exist` });
            return JSON.stringify(erroSintaxe(cmds[0].slice(Math.max(0, cmds[0].length - 20))));
        }
    }
}
