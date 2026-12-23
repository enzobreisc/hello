import { Fragment } from 'react';
import type { ReactNode } from 'react';

/**
 * Lê o `corpo` de uma mensagem: **negrito**, `código`, quebras de linha e menções (@Nome).
 * Monta só nós do React: nada vira HTML, então `<script>` ou `<img onerror>` num corpo
 * aparecem como texto. `{nome}` (a convenção de docs/mensagens) e `{jogador}` viram o nome do jogador.
 */
export function trocarJogador(texto: string, nomeDoJogador: string): string {
    return texto.replace(/\{(?:nome|jogador)\}/g, nomeDoJogador);
}

type Pedaco = { tipo: 'texto' | 'negrito' | 'codigo' | 'mencao'; valor: string };

export function pedacos(linha: string, nomeDoJogador: string): Pedaco[] {
    const saida: Pedaco[] = [];
    const nomes = [nomeDoJogador].filter(Boolean).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const mencao = nomes.length ? `@(?:${nomes.join('|')})(?![\\p{L}\\d])|@[\\p{L}\\d][\\p{L}\\d._-]*` : '@[\\p{L}\\d][\\p{L}\\d._-]*';
    const re = new RegExp(`\\*\\*(.+?)\\*\\*|\`([^\`]+)\`|(${mencao})`, 'gu');
    let ultimo = 0;
    for (const m of linha.matchAll(re)) {
        const i = m.index ?? 0;
        if (i > ultimo) saida.push({ tipo: 'texto', valor: linha.slice(ultimo, i) });
        if (m[1] !== undefined) saida.push({ tipo: 'negrito', valor: m[1] });
        else if (m[2] !== undefined) saida.push({ tipo: 'codigo', valor: m[2] });
        else saida.push({ tipo: 'mencao', valor: m[3] });
        ultimo = i + m[0].length;
    }
    if (ultimo < linha.length) saida.push({ tipo: 'texto', valor: linha.slice(ultimo) });
    return saida;
}

export function mencionaJogador(corpo: string, nomeDoJogador: string): boolean {
    const t = trocarJogador(corpo, nomeDoJogador);
    return pedacos(t, nomeDoJogador).some((p) => p.tipo === 'mencao' && p.valor.slice(1) === nomeDoJogador);
}

export function Corpo({ texto, nomeDoJogador }: { texto: string; nomeDoJogador: string }) {
    const linhas = trocarJogador(texto, nomeDoJogador).split('\n');
    return (
        <>
            {linhas.map((linha, i) => (
                <Fragment key={i}>
                    {i > 0 && <br />}
                    {pedacos(linha, nomeDoJogador).map((p, j): ReactNode => {
                        if (p.tipo === 'negrito') return <strong key={j}>{p.valor}</strong>;
                        if (p.tipo === 'codigo') return <code key={j} className="c26-codigo-inline">{p.valor}</code>;
                        if (p.tipo === 'mencao') {
                            const eu = p.valor.slice(1) === nomeDoJogador;
                            return (
                                <span key={j} className="c26-mencao" data-eu={eu ? '' : undefined}>
                                    {p.valor}
                                </span>
                            );
                        }
                        return <Fragment key={j}>{p.valor}</Fragment>;
                    })}
                </Fragment>
            ))}
        </>
    );
}

/** Uma linha só, sem marcação, para prévias (notificação, lista do celular). */
export function previa(texto: string, nomeDoJogador: string, max = 90): string {
    const limpo = trocarJogador(texto, nomeDoJogador)
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\s*\n+\s*/g, ' ')
        .trim();
    return limpo.length > max ? `${limpo.slice(0, max - 1).trimEnd()}…` : limpo;
}
