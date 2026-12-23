import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent } from 'react';

import type { Anexo } from '../tipos';
import { Clipe } from './desenhos';

const ROTULO: Record<Anexo['tipo'], string> = {
    codigo: 'código',
    log: 'log',
    tabela: 'tabela',
    imagem: 'print',
    arquivo: 'arquivo',
};

function detalhe(a: Anexo): string {
    switch (a.tipo) {
        case 'codigo':
            return `${a.linguagem} · ${a.conteudo.split('\n').length} linhas`;
        case 'log':
            return `${a.conteudo.split('\n').length} linhas`;
        case 'tabela':
            return `${a.linhas.length} linhas · ${a.colunas.length} colunas`;
        case 'imagem':
            return 'print descrito';
        case 'arquivo':
            return a.tamanho;
    }
}

/** Lista de anexos de uma mensagem: cada um é um botão que abre o visualizador. */
export function ListaDeAnexos({ anexos, onAbrir }: { anexos: Anexo[]; onAbrir(indice: number, botao: HTMLElement): void }) {
    if (anexos.length === 0) return null;
    return (
        <ul className="c26-anexos" aria-label="Anexos">
            {anexos.map((a, i) => (
                <li key={i}>
                    <button type="button" className="c26-anexo" data-tipo={a.tipo} onClick={(e) => onAbrir(i, e.currentTarget)}>
                        <span className="c26-anexo-tipo">
                            <Clipe />
                            {ROTULO[a.tipo]}
                        </span>
                        <span className="c26-anexo-titulo">{a.titulo}</span>
                        <span className="c26-anexo-detalhe">{detalhe(a)}</span>
                    </button>
                </li>
            ))}
        </ul>
    );
}

function classeDaLinha(linha: string, linguagem: string): string | undefined {
    if (linguagem !== 'diff') return undefined;
    if (linha.startsWith('+')) return 'c26-linha-mais';
    if (linha.startsWith('-')) return 'c26-linha-menos';
    if (linha.startsWith('@@')) return 'c26-linha-cabeca';
    return undefined;
}

function Conteudo({ anexo }: { anexo: Anexo }) {
    switch (anexo.tipo) {
        case 'codigo': {
            const linhas = anexo.conteudo.split('\n');
            return (
                <pre className="c26-ver-codigo" tabIndex={0}>
                    {linhas.map((l, i) => (
                        <span key={i} className={classeDaLinha(l, anexo.linguagem)}>
                            <span className="c26-num" aria-hidden="true">
                                {i + 1}
                            </span>
                            {l || ' '}
                            {'\n'}
                        </span>
                    ))}
                </pre>
            );
        }
        case 'log':
            return (
                <pre className="c26-ver-log" tabIndex={0}>
                    {anexo.conteudo}
                </pre>
            );
        case 'tabela':
            return (
                <div className="c26-ver-tabela" tabIndex={0}>
                    <table>
                        <thead>
                            <tr>
                                {anexo.colunas.map((c) => (
                                    <th key={c} scope="col">
                                        {c}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {anexo.linhas.map((l, i) => (
                                <tr key={i}>
                                    {l.map((c, j) => (
                                        <td key={j}>{c}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            );
        case 'imagem':
            return (
                <figure className="c26-ver-imagem">
                    {anexo.svg ? (
                        // Data URL num <img>: o navegador desenha o SVG sem rodar script nem buscar nada de fora.
                        <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(anexo.svg)}`} alt={anexo.descricao} />
                    ) : (
                        <div className="c26-print-vazio" aria-hidden="true">
                            <span>sem imagem: só a descrição</span>
                        </div>
                    )}
                    <figcaption>{anexo.descricao}</figcaption>
                </figure>
            );
        case 'arquivo':
            return (
                <p className="c26-ver-arquivo">
                    <code>{anexo.titulo}</code> · {anexo.tamanho}
                    <br />
                    Este arquivo não abre aqui na mesa.
                </p>
            );
    }
}

/** Visualizador de anexo: diálogo com foco no fechar, Esc fecha e o foco volta a quem abriu. */
export function VisualizadorDeAnexo({ anexo, onFechar }: { anexo: Anexo; onFechar(): void }) {
    const fechar = useRef<HTMLButtonElement>(null);
    const caixa = useRef<HTMLDivElement>(null);
    const idTitulo = useId();

    useEffect(() => {
        fechar.current?.focus();
    }, []);

    const teclado = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            onFechar();
            return;
        }
        if (e.key === 'Tab' && caixa.current) {
            const itens = caixa.current.querySelectorAll<HTMLElement>('button, [href], [tabindex]:not([tabindex="-1"])');
            const primeiro = itens[0];
            const ultimo = itens[itens.length - 1];
            if (e.shiftKey && document.activeElement === primeiro) {
                e.preventDefault();
                ultimo.focus();
            } else if (!e.shiftKey && document.activeElement === ultimo) {
                e.preventDefault();
                primeiro.focus();
            }
        }
    };

    return (
        <div className="c26-ver-fundo" onKeyDown={teclado} onClick={(e) => e.target === e.currentTarget && onFechar()}>
            <div ref={caixa} className="c26-ver" role="dialog" aria-modal="true" aria-labelledby={idTitulo} data-tipo={anexo.tipo}>
                <header className="c26-ver-topo">
                    <span className="c26-ver-tipo">{ROTULO[anexo.tipo]}</span>
                    <h3 id={idTitulo}>{anexo.titulo}</h3>
                    <button ref={fechar} type="button" className="c26-botao c26-botao-vazado" onClick={onFechar}>
                        Fechar
                    </button>
                </header>
                <div className="c26-ver-corpo">
                    <Conteudo anexo={anexo} />
                </div>
            </div>
        </div>
    );
}
