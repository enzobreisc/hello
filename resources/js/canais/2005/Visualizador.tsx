/**
 * Janela que abre um anexo: código com numeração (Courier, como o editor de 2005), log em monoespaçado,
 * tabela com cabeçalho, imagem e arquivo que não abre. É um diálogo: foco no "Fechar", Esc fecha e o foco
 * volta para quem abriu (o chamador cuida da volta).
 */
import { useEffect, useRef, type ReactNode } from 'react';

import { tokenizarSql } from '../../editor/realce';

import type { Anexo } from '../tipos';
import { IconeAnexo } from './icones';
import { Janela } from './Janela';

const PROGRAMA: Record<Anexo['tipo'], string> = {
    codigo: 'Bloco de código',
    log: 'Visualizador de log',
    tabela: 'Planilha',
    imagem: 'Visualizador de imagens',
    arquivo: 'Arquivo',
};

/** Uma linha de código; SQL ganha o realce do editor de 2005 (mesmas cores de --ep-sintaxe-*). */
function linhaRealcada(linha: string, linguagem: string): ReactNode {
    if (linguagem.toLowerCase() !== 'sql' || !linha) {
        return linha || ' ';
    }
    const nos: ReactNode[] = [];
    let i = 0;
    for (const t of tokenizarSql(linha)) {
        if (t.de > i) {
            nos.push(linha.slice(i, t.de));
        }
        nos.push(
            <span key={t.de} className={`c5-sx-${t.classe}`}>
                {linha.slice(t.de, t.ate)}
            </span>,
        );
        i = t.ate;
    }
    if (i < linha.length) {
        nos.push(linha.slice(i));
    }
    return nos;
}

/** A imagem vai por data: URL num <img>, que não executa script nenhum que viesse no SVG. */
const urlDaImagem = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

export function Visualizador({ anexo, onFechar }: { anexo: Anexo; onFechar(): void }) {
    const fechar = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        fechar.current?.focus();
    }, [anexo]);

    return (
        <div
            className="c5-visualizador"
            role="dialog"
            aria-modal="true"
            aria-label={`${anexo.titulo}: ${PROGRAMA[anexo.tipo]}`}
            onKeyDown={(e) => {
                if (e.key === 'Escape') {
                    e.stopPropagation();
                    onFechar();
                }
            }}
        >
            <Janela
                titulo={`${anexo.titulo} - ${PROGRAMA[anexo.tipo]}`}
                icone={<IconeAnexo tipo={anexo.tipo} />}
                ativa
                className="c5-janela--anexo"
            >
                <div className="c5-anexo">
                    {anexo.tipo === 'codigo' && (
                        <ol className="c5-anexo__codigo" aria-label={`Código em ${anexo.linguagem}`}>
                            {anexo.conteudo.split('\n').map((l, i) => (
                                <li key={i}>
                                    <span className="c5-anexo__num" aria-hidden="true">
                                        {i + 1}
                                    </span>
                                    <span className="c5-anexo__linha">{linhaRealcada(l, anexo.linguagem)}</span>
                                </li>
                            ))}
                        </ol>
                    )}
                    {anexo.tipo === 'log' && <pre className="c5-anexo__log">{anexo.conteudo}</pre>}
                    {anexo.tipo === 'tabela' && (
                        <div className="c5-anexo__planilha">
                            <table>
                                <thead>
                                    <tr>
                                        <th scope="col" className="c5-anexo__canto" aria-hidden="true" />
                                        {anexo.colunas.map((c) => (
                                            <th key={c} scope="col">
                                                {c}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {anexo.linhas.map((linha, i) => (
                                        <tr key={i}>
                                            <th scope="row" className="c5-anexo__linhanum">
                                                {i + 1}
                                            </th>
                                            {linha.map((cel, j) => (
                                                <td key={j}>{cel}</td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    {anexo.tipo === 'imagem' && (
                        <figure className="c5-anexo__imagem">
                            {anexo.svg ? <img src={urlDaImagem(anexo.svg)} alt={anexo.descricao} /> : null}
                            <figcaption>{anexo.descricao}</figcaption>
                        </figure>
                    )}
                    {anexo.tipo === 'arquivo' && (
                        <div className="c5-anexo__arquivo">
                            <IconeAnexo tipo="arquivo" tamanho={48} />
                            <p>
                                <strong>{anexo.titulo}</strong> ({anexo.tamanho})
                            </p>
                            <p>Não há programa neste PC para abrir este tipo de arquivo.</p>
                        </div>
                    )}
                </div>
                <div className="c5-rodape-janela">
                    <button ref={fechar} type="button" className="c5-botao" onClick={onFechar}>
                        Fechar
                    </button>
                </div>
            </Janela>
        </div>
    );
}
