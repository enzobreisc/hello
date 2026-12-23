import type { BancoSql } from './banco';
import { paraLatin1 } from './banco';
import { PRELUDIO_PHP } from './prelude';

/** O que o motor usa do php-wasm (PhpNode em testes, PhpBase no navegador). */
export interface PhpLike {
    run(codigo: string): Promise<unknown>;
    refresh(): Promise<void>;
    addEventListener(tipo: string, f: (e: { detail: string[] }) => void): void;
    removeEventListener?(tipo: string, f: (e: { detail: string[] }) => void): void;
}

export interface RequisicaoPhp {
    metodo: 'GET' | 'POST';
    get: Record<string, string>;
    post: Record<string, string>;
    cookies: Record<string, string>;
    /** Sessão que veio do servidor (valores serializados em base64). */
    sessao: Record<string, string>;
    /** Relógio falso, em segundos. */
    agora: number;
}

export interface RespostaPhp {
    corpo: string;
    cabecalhos: string[];
    status: number;
    avisos: string[];
    sql: string[];
    contagens: { crypt: number; htmlspecialchars: number; sql: number; sqlSelect: number; contentType: number };
    sessao: Record<string, string>;
    sessaoViva: boolean;
    /** `session_destroy()` foi chamado nesta requisição. */
    destruida: boolean;
    fatal: boolean;
}

const lat1 = (bin: string) => btoa(bin);
const deLat1 = (b64: string) => atob(b64);
const mapa = (m: Record<string, string>) => Object.fromEntries(Object.entries(m).map(([k, v]) => [lat1(paraLatin1(k)), lat1(paraLatin1(v))]));

/** Uma requisição por vez: roda o código do jogador num PHP limpo e devolve corpo, cabeçalhos e registros. */
export class MotorPhp {
    private saida = '';
    private erros = '';
    private pronto: Promise<PhpLike> | null = null;
    /** Chamado quando uma requisição termina: o worker avisa a página, que recomeça o relógio de 2 s. */
    aoTerminarRequisicao: (() => void) | null = null;

    constructor(
        private readonly fabrica: () => Promise<PhpLike>,
        private readonly memoriaMb = 64,
    ) {}

    private async php(): Promise<PhpLike> {
        if (!this.pronto) {
            this.pronto = this.fabrica().then((p) => {
                p.addEventListener('output', (e) => (this.saida += e.detail.join('')));
                p.addEventListener('error', (e) => (this.erros += e.detail.join('')));
                return p;
            });
        }
        return this.pronto;
    }

    /** Carrega o binário do PHP (o primeiro pedido paga a espera). */
    async preparar(): Promise<void> {
        await this.php();
    }

    async requisitar(codigo: string, req: RequisicaoPhp, banco: BancoSql): Promise<RespostaPhp> {
        const php = await this.php();
        this.saida = '';
        this.erros = '';
        (globalThis as unknown as { __helloSql: (b: string, i: number) => string }).__helloSql = (b, i) => banco.executar(b, i === 1);
        const entrada = JSON.stringify({ metodo: req.metodo, get: mapa(req.get), post: mapa(req.post), cookies: mapa(req.cookies), sessao: req.sessao, agora: req.agora });
        const script = `<?php\n$__ENTRADA='${btoa(entrada)}';\n$__CODIGO='${lat1(paraLatin1(codigo))}';\n$__MEM='${this.memoriaMb}M';\n${PRELUDIO_PHP}`;
        let travou = false;
        try {
            await php.run(script);
            await php.refresh();
        } catch {
            travou = true;
        }
        this.aoTerminarRequisicao?.();
        const i = this.saida.lastIndexOf('@@HELLO@@');
        // Depois de uma morte do PHP (memória, erro fatal do motor) a instância não é confiável: a próxima requisição recarrega.
        if (travou || i < 0) this.pronto = null;
        if (i < 0) {
            // O PHP morreu antes de terminar (por exemplo, passou do limite de memória).
            return { corpo: `${this.saida}\nFatal error: o script parou antes do fim (provavelmente passou do limite de memória de ${this.memoriaMb} MB).`, cabecalhos: [], status: 500, avisos: [], sql: [], contagens: { crypt: 0, htmlspecialchars: 0, sql: 0, sqlSelect: 0, contentType: 0 }, sessao: req.sessao, sessaoViva: false, destruida: false, fatal: true };
        }
        const j = JSON.parse(this.saida.slice(i + 9)) as {
            corpo: string;
            cabecalhos: string[];
            status: number;
            avisos: string[];
            sql: string[];
            cont: RespostaPhp['contagens'];
            sessao: Record<string, string> | never[];
            sessaoViva: boolean;
            destruida: boolean;
            fatal: boolean;
        };
        const deB64 = (s: string) => deLat1(s);
        return {
            corpo: deB64(j.corpo),
            cabecalhos: j.cabecalhos.map(deB64),
            status: j.status,
            avisos: j.avisos.map(deB64),
            sql: j.sql.map(deB64),
            contagens: j.cont,
            sessao: Array.isArray(j.sessao) ? {} : j.sessao,
            sessaoViva: j.sessaoViva,
            destruida: j.destruida,
            fatal: j.fatal,
        };
    }
}
