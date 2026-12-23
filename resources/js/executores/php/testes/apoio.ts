import type { BancoSql } from '../banco';
import type { Cliente, Resp } from '../cliente';
import type { MotorPhp } from '../motor';

/** Falha de teste com mensagem para o jogador. */
export class Reprovado extends Error {}

export interface Contexto {
    /** O navegador de mentira desta tentativa (cookie e sessão). */
    c: Cliente;
    banco: BancoSql;
    motor: MotorPhp;
}

export interface TestePhp {
    id: string;
    rodar: (x: Contexto) => Promise<void>;
}

export function esperar(cond: boolean, msg: string): void {
    if (!cond) throw new Reprovado(msg);
}

const trecho = (s: string) => {
    const t = s.replace(/\s+/g, ' ').trim();
    return t === '' ? '(página vazia)' : t.length > 160 ? `${t.slice(0, 160)}…` : t;
};

/** Falha com um aviso útil: o que a página mostrou. */
export function contem(r: Resp, texto: string, o_que: string): void {
    if (!r.corpo.includes(texto)) throw new Reprovado(`${o_que}: a página devia conter ${texto} e mostrou: ${trecho(r.corpo)}`);
}
export function naoContem(r: Resp, texto: string, o_que: string): void {
    if (r.corpo.includes(texto)) throw new Reprovado(`${o_que}: a página não devia conter ${texto}, mas contém: ${trecho(r.corpo)}`);
}

/** Erros e avisos do PHP no corpo ou capturados: qualquer um reprova (o corretor também exige página limpa). */
export function semAvisos(r: Resp, o_que = 'resposta'): void {
    if (r.fatal) {
        const m = /(Fatal error|Parse error)[^\n]*/.exec(r.corpo);
        throw new Reprovado(`${o_que}: o PHP parou com erro: ${m ? m[0].slice(0, 200) : trecho(r.corpo)}`);
    }
    if (r.avisos.length > 0) throw new Reprovado(`${o_que}: o PHP avisou "${r.avisos[0].slice(0, 160)}". Páginas de 2000 não podem mostrar avisos.`);
    const m = /(Notice|Warning|Deprecated|Undefined (index|variable|array key)|Fatal error|Parse error)\b[^\n]*/.exec(r.corpo);
    if (m) throw new Reprovado(`${o_que}: apareceu um aviso do PHP na página: ${m[0].slice(0, 160)}`);
}

export function location(r: Resp): string | null {
    return r.location;
}

export function exigirLocation(r: Resp, parte: string, o_que: string): void {
    if (r.location === null || !r.location.includes(parte)) {
        throw new Reprovado(`${o_que}: faltou header('Location: ${parte}'); ${r.location === null ? 'nenhum Location foi enviado' : `foi enviado Location: ${r.location}`}. A página mostrou: ${trecho(r.corpo)}`);
    }
}

export function semLocation(r: Resp, o_que: string): void {
    if (r.location !== null) throw new Reprovado(`${o_que}: não devia redirecionar, mas enviou Location: ${r.location}`);
}

/** Uma das aspas do SQL de 2000: lê o texto entre aspas (com barra invertida) para conferir o que chegou ao banco. */
export { lerLiteralMySql } from '../banco';

const hashes = new Map<string, string>();
/** crypt() MD5 ($1$...) de uma senha, calculado pelo próprio PHP do jogo. */
export async function hashDe(x: Contexto, senha: string): Promise<string> {
    const k = senha;
    const guardado = hashes.get(k);
    if (guardado) return guardado;
    const r = await x.motor.requisitar(`<?php echo crypt('${senha.replace(/'/g, '')}', '$1$hello$');`, { metodo: 'GET', get: {}, post: {}, cookies: {}, sessao: {}, agora: 0 }, x.banco);
    hashes.set(k, r.corpo);
    return r.corpo;
}

export const q = (s: string) => s.replace(/'/g, "''");
