import { Fragment, type ReactNode } from 'react';

/**
 * Lê o `corpo` de uma mensagem: `**negrito**`, `` `código` `` e quebras de linha. Devolve nós do React, nunca
 * HTML cru: o texto vem de arquivo, mas a regra do projeto é tratar texto como dado. `{nome}` vira o nome do jogador.
 */
export function formatarLinha(linha: string, chave = ''): ReactNode[] {
    const nos: ReactNode[] = [];
    const padrao = /(\*\*[^*]+\*\*|`[^`]+`)/g;
    let ultimo = 0;
    let n = 0;
    for (const achado of linha.matchAll(padrao)) {
        const inicio = achado.index ?? 0;
        if (inicio > ultimo) nos.push(linha.slice(ultimo, inicio));
        const trecho = achado[0];
        if (trecho.startsWith('**')) nos.push(<strong key={`${chave}b${n++}`}>{trecho.slice(2, -2)}</strong>);
        else nos.push(<code key={`${chave}c${n++}`}>{trecho.slice(1, -1)}</code>);
        ultimo = inicio + trecho.length;
    }
    if (ultimo < linha.length) nos.push(linha.slice(ultimo));
    return nos;
}

export function comNome(texto: string, nome: string): string {
    return texto.replaceAll('{nome}', nome);
}

/** Quebra o corpo em parágrafos (linha em branco) e linhas (quebra simples). */
export function paragrafos(corpo: string): string[][] {
    return corpo
        .replace(/\r\n?/g, '\n')
        .split(/\n{2,}/)
        .map((p) => p.split('\n'))
        .filter((p) => p.some((l) => l.trim() !== ''));
}

/** O corpo inteiro: um <p> por parágrafo, com as quebras simples viradas em <br>. */
export function Corpo({ texto, nome, classe }: { texto: string; nome: string; classe?: string }) {
    return (
        <>
            {paragrafos(comNome(texto, nome)).map((linhas, i) => (
                <p key={i} className={classe}>
                    {linhas.map((l, j) => (
                        <Fragment key={j}>
                            {j > 0 && <br />}
                            {formatarLinha(l, `${i}-${j}`)}
                        </Fragment>
                    ))}
                </p>
            ))}
        </>
    );
}

/** Texto plano, sem marcação, para avisos curtos e rótulos acessíveis. */
export function textoPlano(corpo: string): string {
    return corpo.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\s+/g, ' ').trim();
}

/** Corta um texto plano em `max` caracteres, sem partir palavra. */
export function resumo(corpo: string, max = 90): string {
    const plano = textoPlano(corpo);
    if (plano.length <= max) return plano;
    const corte = plano.slice(0, max);
    const espaco = corte.lastIndexOf(' ');
    return `${(espaco > max * 0.6 ? corte.slice(0, espaco) : corte).replace(/[,.;:]$/, '')}…`;
}
