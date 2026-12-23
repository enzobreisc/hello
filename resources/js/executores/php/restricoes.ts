import type { Resp } from './cliente';

/** Tira os comentários do PHP (//, # e bloco) sem mexer em textos entre aspas nem no HTML fora de <?php ?>. */
export function tirarComentariosPhp(src: string): string {
    let out = '';
    let i = 0;
    let php = false;
    while (i < src.length) {
        if (!php) {
            const a = src.indexOf('<?', i);
            if (a < 0) return out + src.slice(i);
            const m = /^<\?(php|=)?/.exec(src.slice(a));
            out += src.slice(i, a) + (m ? m[0] : '<?');
            i = a + (m ? m[0].length : 2);
            php = true;
            continue;
        }
        const c = src[i];
        if (c === '?' && src[i + 1] === '>') {
            out += '?>';
            i += 2;
            php = false;
        } else if (c === "'" || c === '"') {
            let j = i + 1;
            while (j < src.length && src[j] !== c) j += src[j] === '\\' ? 2 : 1;
            out += src.slice(i, j + 1);
            i = j + 1;
        } else if (c === '/' && src[i + 1] === '*') {
            const f = src.indexOf('*/', i + 2);
            const fim = f < 0 ? src.length : f + 2;
            out += src.slice(i, fim).replace(/[^\n]/g, ' ');
            i = fim;
        } else if (c === '#' || (c === '/' && src[i + 1] === '/')) {
            while (i < src.length && src[i] !== '\n' && !(src[i] === '?' && src[i + 1] === '>')) i++;
        } else {
            out += c;
            i++;
        }
    }
    return out;
}

export function linhasDeCodigoPhp(src: string): number {
    return tirarComentariosPhp(src)
        .split('\n')
        .filter((l) => l.trim() !== '').length;
}

export function usaFuncaoPhp(src: string, nome: string): boolean {
    const limpo = tirarComentariosPhp(src).replace(/'(?:\\.|[^'\\])*'/g, "''").replace(/"(?:\\.|[^"\\])*"/g, '""');
    return new RegExp(`(^|[^A-Za-z0-9_>$:])${nome}\\s*\\(`, 'i').test(limpo);
}

/** Medidas do modo Difícil: as de texto e as contadas durante os testes (por página = por requisição). */
export function violacoesPhp(src: string, r: Record<string, unknown>, respostas: Resp[]): string[] {
    const out: string[] = [];
    const max = Number(r.max_linhas_codigo ?? 0);
    if (max > 0) {
        const n = linhasDeCodigoPhp(src);
        if (n > max) out.push(`o código tem ${n} linhas (sem comentários nem linhas em branco); o limite é ${max}`);
    }
    const proibidas = Array.isArray(r.funcoes_proibidas) ? (r.funcoes_proibidas as string[]) : [];
    for (const f of proibidas) if (usaFuncaoPhp(src, f)) out.push(`o desafio proíbe usar ${f}()`);
    const pior = (campo: keyof Resp['contagens']) => respostas.reduce((m, x) => Math.max(m, x.contagens[campo]), 0);
    const limite = (chave: string, campo: keyof Resp['contagens'], texto: string) => {
        if (r[chave] === undefined) return;
        const n = pior(campo);
        if (n > Number(r[chave])) out.push(`${n} ${texto} numa só página; o limite é ${String(r[chave])}`);
    };
    limite('max_chamadas_htmlspecialchars', 'htmlspecialchars', 'chamadas a htmlspecialchars');
    limite('max_chamadas_crypt', 'crypt', 'chamadas a crypt');
    limite('max_consultas_sql', 'sql', 'consultas SQL');
    limite('max_consultas_select_por_pagina', 'sqlSelect', 'consultas SELECT');
    limite('max_consultas_por_pagina', 'sql', 'consultas SQL');
    return out;
}
