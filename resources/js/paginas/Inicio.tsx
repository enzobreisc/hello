import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';

import quarto1985 from '../../../design/svg/quarto-1985.svg?url';
import simbolo from '../../../design/svg/hello-simbolo.svg?url';
import Layout from '../componentes/Layout';
import EsperaPorDemora from '../cutscenes/abertura/EsperaPorDemora';
import { corDaFase, useReduzirMovimento } from '../tema';
import type { PropsCompartilhadas } from '../tipos';

import './inicio.css';

const epocas = [
    { fase: 1, ext: 'asm', ano: 1985, nome: 'Assembly' },
    { fase: 2, ext: 'c', ano: 1989, nome: 'C' },
    { fase: 3, ext: 'php', ano: 2000, nome: 'PHP' },
    { fase: 4, ext: 'sql', ano: 2005, nome: 'SQL' },
    { fase: 5, ext: 'js', ano: 2015, nome: 'JavaScript' },
    { fase: 6, ext: 'md', ano: 2026, nome: 'Agentes de IA' },
];

/** Para quem já tem jogador: se já fez alguma coisa e para onde "Continuar" leva (o servidor decide). */
export interface Jornada {
    comecou: boolean;
    destino: string;
}

export default function Inicio({ fasesAtivas, jornada }: { fasesAtivas: number[]; jornada: Jornada | null }) {
    const { jogador } = usePage<PropsCompartilhadas>().props;
    const reduzirMovimento = useReduzirMovimento();
    const [confirmando, setConfirmando] = useState(false);
    const [zerando, setZerando] = useState(false);

    /** Zera o avanço do jogador logado (o servidor só mexe nas linhas dele). Volta ao início com o botão de 1985. */
    function zerarJornada() {
        setZerando(true);
        router.post('/jornada/nova', { confirmar: true }, { onFinish: () => setZerando(false), onSuccess: () => setConfirmando(false) });
    }

    return (
        <Layout larga>
            <Head title="Início" />
            {/* Estrutura da tela de início da identidade (design/componentes.md, seção 8): marca e lista à esquerda,
                a mesa de 1985 à direita. É moldura do jogo: tinta, papel e âmbar. */}
            <div className="inicio">
                <div className="inicio-texto">
                    <img className="inicio-simbolo" src={simbolo} width={84} height={84} alt="" />
                    <h1 className="inicio-marca">
                        hello<span>.*</span>
                    </h1>
                    <p className="inicio-lede">
                        Um PC e um dev, do Assembly de 1985 aos agentes de IA de 2026. Resolva as tarefas de cada época e veja a sua mesa
                        mudar de década.
                    </p>
                    {jogador && jornada?.comecou ? (
                        <Link href={jornada.destino} className="botao inicio-jornada">
                            Continuar a jornada
                        </Link>
                    ) : jogador ? (
                        <Link href={jornada?.destino ?? '/introducao'} className="botao inicio-jornada">
                            Começar a jornada <span className="mono">1985</span>
                        </Link>
                    ) : (
                        <button type="button" className="botao inicio-jornada" onClick={() => router.post('/visitante')}>
                            Jogar como visitante <span className="mono">1985</span>
                        </button>
                    )}
                    {jogador && jornada?.comecou &&
                        (confirmando ? (
                            <div role="group" aria-labelledby="nova-jornada-pergunta">
                                <p id="nova-jornada-pergunta">
                                    Apagar todo o avanço deste jogo? Tarefas, pontos e ranking voltam a zero. Não dá para desfazer.
                                </p>
                                <button type="button" className="botao perigo" disabled={zerando} onClick={zerarJornada}>
                                    Sim, apagar e recomeçar
                                </button>{' '}
                                <button type="button" className="botao secundario" disabled={zerando} onClick={() => setConfirmando(false)}>
                                    Cancelar
                                </button>
                            </div>
                        ) : (
                            <button type="button" className="botao secundario" onClick={() => setConfirmando(true)}>
                                Nova jornada
                            </button>
                        ))}
                    <section aria-labelledby="epocas" className="inicio-epocas">
                        <h2 id="epocas">Ir direto para uma época</h2>
                        <ul className="lista">
                            {epocas.filter((e) => fasesAtivas.includes(e.fase)).map((e) => (
                                <li key={e.fase}>
                                    <Link href={`/fase/${e.fase}`}>
                                        <span className="mono inicio-arquivo">
                                            hello<span style={{ color: corDaFase[e.fase] }}>.{e.ext}</span>
                                        </span>
                                        <span className="suave">
                                            {e.ano} · {e.nome}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                    <p className="suave inicio-mais">
                        <Link href="/spec">Ver por dentro</Link>
                        <span aria-hidden="true">·</span>
                        <Link href="/status">Status</Link>
                    </p>
                </div>
                <img className="inicio-mesa" src={quarto1985} width={1280} height={800} alt="" />
            </div>
            <EsperaPorDemora reduzirMovimento={reduzirMovimento} />
        </Layout>
    );
}
