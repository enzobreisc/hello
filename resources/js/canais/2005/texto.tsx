/**
 * Texto das mensagens de 2005: o corpo é dado (vem de JSON e, um dia, de outras pessoas), nunca HTML.
 * Este leitor só entende **negrito**, `código`, quebras de linha, citação de e-mail (linhas com "> ")
 * e emoticons de texto, e devolve nós do React. Nada passa por innerHTML.
 */
import { Fragment, type ReactNode } from 'react';

/** Emoticons de texto da época, com o nome que o leitor de tela fala. Sem emoji: é 2005. */
export const EMOTICONS: Record<string, string> = {
    ':-)': 'sorriso',
    ':)': 'sorriso',
    ';-)': 'piscadela',
    ';)': 'piscadela',
    ':-(': 'triste',
    ':(': 'triste',
    ':-P': 'língua de fora',
    ':P': 'língua de fora',
    ':p': 'língua de fora',
    ':-D': 'gargalhada',
    ':D': 'gargalhada',
    ':-O': 'espanto',
    ':O': 'espanto',
    ':-|': 'sem graça',
    ':|': 'sem graça',
    'XD': 'rindo muito',
    '^^': 'contente',
    '\\o/': 'comemorando',
    '<3': 'coração',
};

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Os mais longos primeiro, para ":-)" não virar ":" + "-)". Emoticon só vale entre espaços ou pontuação.
const PADRAO_EMOTICON = Object.keys(EMOTICONS)
    .sort((a, b) => b.length - a.length)
    .map(escapar)
    .join('|');

const PADRAO_INLINE = new RegExp(
    '(`[^`\\n]+`)|(\\*\\*[^*\\n]+\\*\\*)|(?<=^|[\\s(])(' + PADRAO_EMOTICON + ')(?=$|[\\s.,!?)])',
    'g',
);

/** Negrito, código e emoticons de uma linha. */
export function textoInline(linha: string, chave = 'l'): ReactNode[] {
    const nos: ReactNode[] = [];
    let ultimo = 0;
    let i = 0;
    for (const m of linha.matchAll(PADRAO_INLINE)) {
        const inicio = m.index ?? 0;
        if (inicio > ultimo) {
            nos.push(linha.slice(ultimo, inicio));
        }
        const k = `${chave}-${i++}`;
        if (m[1]) {
            nos.push(
                <code key={k} className="c5-codigo-inline">
                    {m[1].slice(1, -1)}
                </code>,
            );
        } else if (m[2]) {
            nos.push(<strong key={k}>{m[2].slice(2, -2)}</strong>);
        } else if (m[3]) {
            nos.push(
                <span key={k} className="c5-emoticon" role="img" aria-label={EMOTICONS[m[3]]}>
                    {m[3]}
                </span>,
            );
        }
        ultimo = inicio + m[0].length;
    }
    if (ultimo < linha.length) {
        nos.push(linha.slice(ultimo));
    }
    return nos;
}

type Bloco = { tipo: 'texto'; linhas: string[] } | { tipo: 'citacao'; linhas: string[] };

/** Separa o corpo em parágrafos e citações (linhas que começam com ">"). Linha vazia separa parágrafo. */
export function blocosDoCorpo(corpo: string): Bloco[] {
    const blocos: Bloco[] = [];
    for (const linha of corpo.replace(/\r\n?/g, '\n').split('\n')) {
        const citada = /^>\s?/.test(linha);
        const tipo = citada ? 'citacao' : 'texto';
        const conteudo = citada ? linha.replace(/^>\s?/, '') : linha;
        const atual = blocos[blocos.length - 1];
        if (!citada && conteudo.trim() === '') {
            if (atual && !(atual.tipo === 'texto' && atual.linhas.length === 0)) {
                blocos.push({ tipo: 'texto', linhas: [] });
            }
            continue;
        }
        if (atual && atual.tipo === tipo) {
            atual.linhas.push(conteudo);
        } else {
            blocos.push({ tipo, linhas: [conteudo] });
        }
    }
    return blocos.filter((b) => b.linhas.length > 0);
}

function linhasComQuebra(linhas: string[], chave: string): ReactNode[] {
    return linhas.map((l, i) => (
        <Fragment key={`${chave}-${i}`}>
            {i > 0 && <br />}
            {textoInline(l, `${chave}-${i}`)}
        </Fragment>
    ));
}

/** O corpo inteiro como parágrafos e citações. */
export function CorpoDaMensagem({ corpo }: { corpo: string }) {
    return (
        <>
            {blocosDoCorpo(corpo).map((b, i) =>
                b.tipo === 'citacao' ? (
                    <blockquote key={i} className="c5-citacao">
                        {linhasComQuebra(b.linhas, `c${i}`)}
                    </blockquote>
                ) : (
                    <p key={i}>{linhasComQuebra(b.linhas, `p${i}`)}</p>
                ),
            )}
        </>
    );
}

/** Texto puro, sem marcação: para resumos de uma linha (lista de e-mails, balão da bandeja). */
export function textoPuro(corpo: string): string {
    return corpo
        .replace(/\r\n?/g, '\n')
        .split('\n')
        .filter((l) => !/^>/.test(l))
        .join(' ')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * O conteúdo do mensageiro começa com "Fulano diz:" numa linha sozinha (docs/mensagens/README.md), e o Papo já
 * escreve esse cabeçalho com a hora em cima da fala. Na tela, a linha do corpo sai para não aparecer duas vezes.
 */
export function semCabecalhoDoPapo(corpo: string): string {
    return corpo.replace(/^[^\n:]{1,40} diz:[ \t]*\r?\n/, '');
}
