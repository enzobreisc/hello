import { Head, Link, router, usePage } from '@inertiajs/react';

import Layout from '../componentes/Layout';
import EsperaPorDemora from '../cutscenes/abertura/EsperaPorDemora';
import { corDaFase, useReduzirMovimento } from '../tema';
import type { PropsCompartilhadas } from '../tipos';

const epocas = [
    { fase: 1, ext: 'asm', ano: 1985, nome: 'Assembly' },
    { fase: 2, ext: 'c', ano: 1989, nome: 'C' },
    { fase: 3, ext: 'php', ano: 2000, nome: 'PHP' },
    { fase: 4, ext: 'sql', ano: 2005, nome: 'SQL' },
    { fase: 5, ext: 'js', ano: 2015, nome: 'JavaScript' },
    { fase: 6, ext: 'md', ano: 2026, nome: 'Agentes de IA' },
];

export default function Inicio({ fasesAtivas }: { fasesAtivas: number[] }) {
    const { jogador } = usePage<PropsCompartilhadas>().props;
    const reduzirMovimento = useReduzirMovimento();

    return (
        <Layout>
            <Head title="Início" />
            <h1>Um PC, seis épocas da programação.</h1>
            <p className="suave">Resolva quatro tarefas em cada uma e veja a sua mesa mudar de década.</p>
            {jogador ? (
                <Link href="/abertura" className="botao">
                    Continuar a jornada
                </Link>
            ) : (
                <button type="button" className="botao" onClick={() => router.post('/visitante')}>
                    Jogar como visitante
                </button>
            )}
            <section aria-labelledby="epocas">
                <h2 id="epocas">Ir direto para uma época</h2>
                <ul className="lista">
                    {epocas.filter((e) => fasesAtivas.includes(e.fase)).map((e) => (
                        <li key={e.fase}>
                            <Link href={`/fase/${e.fase}`}>
                                <span className="mono">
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
            <EsperaPorDemora reduzirMovimento={reduzirMovimento} />
        </Layout>
    );
}
