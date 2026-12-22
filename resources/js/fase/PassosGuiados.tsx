import { useEffect, useState } from 'react';

import type { ConteudoFacil } from '../tipos';

interface Props {
    tarefa: string;
    conteudo: ConteudoFacil;
    /** A etapa que o jogador tenta vencer agora. */
    etapa: number;
}

function chave(tarefa: string): string {
    return `hello:passos:${tarefa}`;
}

function ler(tarefa: string): string[] {
    try {
        const bruto = window.localStorage.getItem(chave(tarefa));
        const dados: unknown = bruto ? JSON.parse(bruto) : [];
        return Array.isArray(dados) ? dados.filter((d): d is string => typeof d === 'string') : [];
    } catch {
        return [];
    }
}

/**
 * "Passo a passo" do Fácil: visão geral, o que lembrar antes e os passos da etapa, cada um com um exemplo mínimo
 * e uma marca de concluído. Passos de etapas já vencidas aparecem concluídos.
 */
export default function PassosGuiados({ tarefa, conteudo, etapa }: Props) {
    const [feitos, setFeitos] = useState<string[]>(() => ler(tarefa));

    useEffect(() => setFeitos(ler(tarefa)), [tarefa]);

    const marcar = (id: string) => {
        setFeitos((atual) => {
            const novo = atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id];
            try {
                window.localStorage.setItem(chave(tarefa), JSON.stringify(novo));
            } catch {
                // Sem armazenamento: a marca vale só nesta página.
            }
            return novo;
        });
    };

    const daEtapa = conteudo.passos.filter((p) => p.etapa === etapa);
    const anteriores = conteudo.passos.filter((p) => p.etapa < etapa);

    return (
        <section className="passos" aria-label="Passo a passo">
            <h3>Passo a passo</h3>
            {conteudo.visao_geral && <p className="passos-visao">{conteudo.visao_geral}</p>}
            {conteudo.pre_requisitos.length > 0 && (
                <details className="passos-antes">
                    <summary>O que vale lembrar antes</summary>
                    <ul>
                        {conteudo.pre_requisitos.map((p) => (
                            <li key={p}>{p}</li>
                        ))}
                    </ul>
                </details>
            )}
            {daEtapa.length === 0 ? (
                <p className="suave">Esta etapa não tem passos escritos ainda. O guia da linguagem e as pistas (grátis) ajudam.</p>
            ) : (
                <ol className="passos-lista">
                    {daEtapa.map((p, i) => {
                        const id = `${p.etapa}-${i}`;
                        const pronto = feitos.includes(id);
                        return (
                            <li key={id} className={pronto ? 'passo passo-feito' : 'passo'}>
                                <label>
                                    <input type="checkbox" checked={pronto} onChange={() => marcar(id)} />
                                    <span className="passo-titulo">{p.titulo}</span>
                                    <span className="visualmente-oculto">{pronto ? ': concluído' : ': a fazer'}</span>
                                </label>
                                <p>{p.explicacao}</p>
                                {p.exemplo_minimo && (
                                    <pre className="passo-exemplo">
                                        <code>{p.exemplo_minimo}</code>
                                    </pre>
                                )}
                            </li>
                        );
                    })}
                </ol>
            )}
            {anteriores.length > 0 && (
                <p className="suave passos-anteriores">
                    <span aria-hidden="true">✓ </span>
                    {anteriores.length === 1 ? '1 passo de etapa anterior já está concluído.' : `${anteriores.length} passos de etapas anteriores já estão concluídos.`}
                </p>
            )}
        </section>
    );
}
