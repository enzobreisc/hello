import type { BancoSql } from './banco';
import type { MotorPhp, RespostaPhp } from './motor';

export interface Resp extends RespostaPhp {
    /** Valor de `Location:` (ou null). */
    location: string | null;
}

/** Divide o texto do jogador em arquivos: a primeira parte é o hello.php; uma linha `// nome.php` abre outro arquivo. */
export function separarArquivos(codigo: string): Record<string, string> {
    const arquivos: Record<string, string> = {};
    let nome = 'hello.php';
    let atual: string[] = [];
    for (const linha of codigo.split('\n')) {
        const m = /^\s*\/\/\s*([A-Za-z0-9_.-]+\.php)\s*$/.exec(linha);
        if (m) {
            arquivos[nome] = atual.join('\n');
            nome = m[1];
            atual = [];
        } else atual.push(linha);
    }
    arquivos[nome] = atual.join('\n');
    return arquivos;
}

/** Um navegador de mentira: guarda o cookie da sessão e a sessão no "servidor" entre as requisições. */
export class Cliente {
    sid: string | null = null;
    agora = 1_000_000;
    readonly respostas: Resp[] = [];
    private readonly sessoes = new Map<string, Record<string, string>>();
    private seq = 0;

    constructor(
        private readonly motor: MotorPhp,
        private readonly arquivos: Record<string, string>,
        readonly banco: BancoSql,
        private readonly extras: Record<string, string> = {},
    ) {}

    /** O navegador esquece o cookie (visitante novo, sem sessão). */
    esquecerCookie(): void {
        this.sid = null;
    }

    avancar(segundos: number): void {
        this.agora += segundos;
    }

    private async pedir(arquivo: string, metodo: 'GET' | 'POST', get: Record<string, string>, post: Record<string, string>): Promise<Resp> {
        const codigo = this.extras[arquivo] ?? this.arquivos[arquivo];
        if (codigo === undefined) throw new Error(`o arquivo ${arquivo} não existe`);
        const r = await this.motor.requisitar(codigo, { metodo, get, post, cookies: this.sid ? { HELLOSID: this.sid } : {}, sessao: (this.sid && this.sessoes.get(this.sid)) || {}, agora: this.agora }, this.banco);
        if (r.destruida) {
            if (this.sid) this.sessoes.delete(this.sid);
        } else if (r.sessaoViva) {
            if (!this.sid) this.sid = `s${++this.seq}`;
            this.sessoes.set(this.sid, r.sessao);
        }
        const loc = r.cabecalhos.find((c) => /^location:/i.test(c));
        const resp: Resp = { ...r, location: loc ? loc.replace(/^location:\s*/i, '') : null };
        this.respostas.push(resp);
        return resp;
    }

    get(consulta: Record<string, string> = {}, arquivo = 'hello.php'): Promise<Resp> {
        return this.pedir(arquivo, 'GET', consulta, {});
    }

    post(campos: Record<string, string> = {}, consulta: Record<string, string> = {}, arquivo = 'hello.php'): Promise<Resp> {
        return this.pedir(arquivo, 'POST', consulta, campos);
    }

    /** O valor guardado na sessão do cookie atual (inteiros e textos), ou undefined. */
    sessao(nome: string): string | number | undefined {
        const bruto = this.sid ? this.sessoes.get(this.sid)?.[nome] : undefined;
        if (bruto === undefined) return undefined;
        const s = atob(bruto);
        const i = /^i:(-?\d+);$/.exec(s);
        if (i) return Number(i[1]);
        const t = /^s:\d+:"([\s\S]*)";$/.exec(s);
        return t ? t[1] : s;
    }
}
