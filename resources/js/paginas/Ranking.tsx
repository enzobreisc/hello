import { Head, Link } from '@inertiajs/react';

import Layout from '../componentes/Layout';
import '../componentes/ranking.css';

export interface LinhaDoRanking {
    posicao: number;
    jogador: string;
    pontos: number;
    tarefas: number;
}

interface Props {
    linhas: LinhaDoRanking[];
    pagina: number;
    paginas: number;
    total: number;
    por_pagina: number;
    eu: {
        jogador: string;
        fora_do_ranking: boolean;
        situacao: { posicao: number; pontos: number; tarefas: number } | null;
    } | null;
}

/** As tarefas da versão 1: cinco por fase, três fases com correção no servidor. */
const TAREFAS_DA_VERSAO = 15;

export function Fita({ feitas }: { feitas: number }) {
    return (
        <span className="fita" role="img" aria-label={`${feitas} de ${TAREFAS_DA_VERSAO} tarefas`}>
            {Array.from({ length: TAREFAS_DA_VERSAO }, (_, i) => (
                <i key={i} className={i < feitas ? 'acesa' : undefined} />
            ))}
        </span>
    );
}

export default function Ranking({ linhas, pagina, paginas, total, eu }: Props) {
    return (
        <Layout>
            <Head title="Ranking" />
            <div className="placar">
                <div className="cabecalho-placar">
                    <div>
                        <p className="suave mono eyebrow">só conta tarefa corrigida no servidor e feita sem ver a solução</p>
                        <h1>Ranking</h1>
                    </div>
                    <p className="suave descricao">
                        Pontos por tarefa, com o modo (×0,5, ×1 ou ×1,5) e o desconto das pistas. A fita mostra as tarefas concluídas.
                    </p>
                </div>

                {eu?.situacao ? (
                    <div className="sua-vez">
                        <div>
                            <p className="suave">
                                Você, como <span className="mono">{eu.jogador}</span>
                            </p>
                            <p>
                                {eu.situacao.pontos} {eu.situacao.pontos === 1 ? 'ponto' : 'pontos'} · {eu.situacao.tarefas} {eu.situacao.tarefas === 1 ? 'tarefa' : 'tarefas'}
                            </p>
                        </div>
                        <span className="numero-grande" aria-label={`Posição ${eu.situacao.posicao}`}>
                            #{eu.situacao.posicao}
                        </span>
                        <Link href="/perfil" className="botao secundario">
                            Ver meu perfil
                        </Link>
                    </div>
                ) : eu ? (
                    <div className="sua-vez">
                        <p>
                            {eu.fora_do_ranking
                                ? 'Você escolheu ficar fora do ranking.'
                                : 'Conclua uma tarefa sem ajuda para entrar no ranking.'}
                        </p>
                        <Link href="/perfil" className="botao secundario">
                            Meu perfil
                        </Link>
                    </div>
                ) : null}

                {linhas.length === 0 ? (
                    <p className="vazio">Ninguém pontuou ainda. A primeira tarefa concluída abre o placar.</p>
                ) : (
                    <div className="placar-rolavel" role="region" aria-label="Classificação" tabIndex={0}>
                    <table className="tabela-placar">
                        <caption className="suave">
                            {total} {total === 1 ? 'jogador' : 'jogadores'} · página {pagina} de {paginas}
                        </caption>
                        <thead>
                            <tr>
                                <th scope="col" className="pos">
                                    Posição
                                </th>
                                <th scope="col">Jogador</th>
                                <th scope="col" className="pts">
                                    Pontos
                                </th>
                                <th scope="col" className="fita-col">
                                    Tarefas
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {linhas.map((l) => {
                                const souEu = eu?.jogador === l.jogador;

                                return (
                                    <tr
                                        key={l.posicao}
                                        className={[l.posicao <= 3 ? 'top' : '', souEu ? 'eu' : ''].join(' ').trim() || undefined}
                                    >
                                        <td className="pos">#{l.posicao}</td>
                                        <td>
                                            <Link href={`/jogador/${l.jogador}`} className="quem">
                                                {l.jogador}
                                            </Link>
                                            {souEu && <span className="voce">você</span>}
                                        </td>
                                        <td className="pts">{l.pontos}</td>
                                        <td className="fita-col">
                                            <Fita feitas={l.tarefas} />
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    </div>
                )}

                {paginas > 1 && (
                    <nav className="paginas" aria-label="Páginas do ranking">
                        {pagina > 1 ? (
                            <Link href={`/ranking?pagina=${pagina - 1}`} className="botao secundario">
                                ← Anterior
                            </Link>
                        ) : (
                            <span />
                        )}
                        {pagina < paginas ? (
                            <Link href={`/ranking?pagina=${pagina + 1}`} className="botao secundario">
                                Próxima →
                            </Link>
                        ) : (
                            <span />
                        )}
                    </nav>
                )}
            </div>
        </Layout>
    );
}
