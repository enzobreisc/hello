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

/** Divide em comandos respeitando aspas e comentários; o MySQL do PHP de 2000 só aceitava um por mysql_query. */
export function comandosDe(sql: string): string[] {
    const out: string[] = [];
    let atual = '';
    let i = 0;
    while (i < sql.length) {
        const c = sql[i];
        if (c === "'" || c === '"' || c === '`') {
            let j = i + 1;
            while (j < sql.length) {
                if (sql[j] === c && sql[j + 1] === c) j += 2;
                else if (sql[j] === c) break;
                else j++;
            }
            atual += sql.slice(i, j + 1);
            i = j + 1;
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
    return out.map((x) => x.trim()).filter((x) => x !== '');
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
        const cmds = comandosDe(sql);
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
