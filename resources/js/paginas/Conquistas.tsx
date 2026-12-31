import { Head, Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

import Layout from '../componentes/Layout';
import { DESENHO_DA_LEMBRANCA, DESENHO_DO_SELO } from '../conquistas/desenhos';
import '../conquistas/conquistas.css';
import { corDaFase } from '../tema';

interface Item {
    codigo: string;
    titulo: string;
    fase: number;
    ano: number | null;
    ganha: boolean;
}

interface Props {
    selos: Item[];
    lembrancas: Item[];
}

/** Desenho genérico (um selo liso): vale para a conquista que o servidor definir e a tela ainda não desenhou. */
const GENERICO: ReactNode = <path d="M40 18l6.5 13.3 14.7 2.1-10.6 10.4 2.5 14.6L40 51.4 26.9 58.4l2.5-14.6L18.8 33.4l14.7-2.1z" fill="#F2F0E8" stroke="#101218" strokeWidth="3" strokeLinejoin="round" />;

function Selo({ s }: { s: Item }) {
    const cor = corDaFase[s.fase] ?? '#c9c6bc';
    const desenho = DESENHO_DO_SELO[s.codigo] ?? GENERICO;
    return (
        <li className={`cq-selo ${s.ganha ? 'ok' : 'off'}`} data-codigo={s.codigo}>
            {s.ano !== null && <span className="cq-ano">{s.ano}</span>}
            <svg viewBox="0 0 80 80" aria-hidden="true" focusable="false" className="cq-selo-img">
                {s.ganha ? (
                    <>
                        <circle cx="40" cy="40" r="37" fill={cor} stroke="#101218" strokeWidth="4" />
                        <circle cx="40" cy="40" r="31" fill="none" stroke="#101218" strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" />
                        <g transform="translate(40 40) scale(.96) translate(-40 -40)">{desenho}</g>
                    </>
                ) : (
                    <>
                        <circle cx="40" cy="40" r="37" fill="#171A22" stroke="#343846" strokeWidth="3" strokeDasharray="5 5" />
                        <g className="cq-lock" transform="translate(40 40) scale(.96) translate(-40 -40)">{desenho}</g>
                    </>
                )}
            </svg>
            <h3>{s.titulo}</h3>
            <p>{s.ganha ? 'Conquistado' : 'Ainda por descobrir'}</p>
        </li>
    );
}

function Lembranca({ l }: { l: Item }) {
    const desenho = DESENHO_DA_LEMBRANCA[l.codigo] ?? GENERICO;
    return (
        <li className={`cq-lem ${l.ganha ? 'ok' : 'off'}`} data-codigo={l.codigo}>
            <div className="cq-lem-ic">
                <svg viewBox="0 0 80 80" aria-hidden="true" focusable="false">
                    {l.ganha ? desenho : <g className="cq-lock">{desenho}</g>}
                </svg>
            </div>
            <div>
                {l.ano !== null && <span className="cq-ano">{l.ano}</span>}
                <h3>{l.ganha ? l.titulo : l.ano !== null ? `Lembrança de ${l.ano}` : 'Lembrança'}</h3>
                {!l.ganha && <p>{l.ano !== null ? `Termine as cinco tarefas de ${l.ano}.` : 'Termine as cinco tarefas da época.'}</p>}
            </div>
        </li>
    );
}

/**
 * Selos e lembranças do escritório. Só leitura do que o servidor mandou: nada aqui decide, concede nem guarda
 * conquista, e nenhum selo dá ponto. O selo por ganhar aparece em silhueta, com o nome mas sem a regra (ela é do servidor).
 */
export default function Conquistas({ selos, lembrancas }: Props) {
    const selosGanhos = selos.filter((s) => s.ganha).length;
    const lembrancasGanhas = lembrancas.filter((l) => l.ganha).length;

    return (
        <Layout>
            <Head title="Conquistas e lembranças" />
            <section className="cq" aria-labelledby="cq-titulo">
                <header className="cq-topo">
                    <Link href="/" className="botao secundario cq-voltar" aria-label="Voltar">
                        <span aria-hidden="true">←</span> <span className="cq-voltar-txt">Voltar</span>
                    </Link>
                    <h1 id="cq-titulo">Conquistas e lembranças</h1>
                    <p className="cq-contagem">
                        <span className="cq-chip" data-testid="contagem-selos">
                            <b>{selosGanhos}</b> de {selos.length} selos
                        </span>
                        <span className="cq-chip" data-testid="contagem-lembrancas">
                            <b>{lembrancasGanhas}</b> de {lembrancas.length} lembranças
                        </span>
                    </p>
                </header>
                <p className="cq-sub">São só enfeite: ninguém ganha vantagem com eles.</p>
                <div className="cq-colunas">
                    <section aria-labelledby="cq-lem-t" className="cq-esq">
                        <h2 id="cq-lem-t" className="cq-tit">
                            <span>Lembranças</span>
                            <span>a parede de 2026</span>
                        </h2>
                        <ul className="cq-lista cq-lems">
                            {lembrancas.map((l) => (
                                <Lembranca key={l.codigo} l={l} />
                            ))}
                        </ul>
                    </section>
                    <section aria-labelledby="cq-selo-t" className="cq-dir">
                        <h2 id="cq-selo-t" className="cq-tit">
                            <span>Selos</span>
                            <span>por época</span>
                        </h2>
                        <ul className="cq-lista cq-selos">
                            {selos.map((s) => (
                                <Selo key={s.codigo} s={s} />
                            ))}
                        </ul>
                    </section>
                </div>
            </section>
        </Layout>
    );
}
