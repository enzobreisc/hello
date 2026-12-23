/** Medidas do modo Difícil que dependem só do texto do código. */

export function tirarComentariosC(src: string): string {
    return src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/\/\/[^\n]*/g, '');
}

/** Linhas que não são vazias nem só comentário. */
export function linhasDeCodigo(src: string): number {
    return tirarComentariosC(src)
        .split('\n')
        .filter((l) => l.trim() !== '').length;
}

export function usaFuncao(src: string, nome: string): boolean {
    const limpo = tirarComentariosC(src).replace(/"(?:\\.|[^"\\])*"/g, '""');
    return new RegExp(`(^|[^A-Za-z0-9_])${nome}\\s*\\(`).test(limpo);
}

export function violacoesDeTexto(src: string, r: Record<string, unknown>): string[] {
    const out: string[] = [];
    const max = Number(r.max_linhas_codigo ?? 0);
    if (max > 0) {
        const n = linhasDeCodigo(src);
        if (n > max) out.push(`o código tem ${n} linhas (sem comentários nem linhas em branco); o limite é ${max}`);
    }
    const proibidas = Array.isArray(r.funcoes_proibidas) ? (r.funcoes_proibidas as string[]) : [];
    for (const f of proibidas) if (usaFuncao(src, f)) out.push(`o desafio proíbe usar ${f}()`);
    return out;
}
