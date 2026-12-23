declare module 'sql.js' {
    export interface Resultado {
        columns: string[];
        values: unknown[][];
    }
    export interface Banco {
        exec(sql: string): Resultado[];
        run(sql: string): Banco;
        getRowsModified(): number;
        close(): void;
    }
    export interface SqlJs {
        Database: new () => Banco;
    }
    export default function initSqlJs(config?: { locateFile?: (arquivo: string) => string }): Promise<SqlJs>;
}
