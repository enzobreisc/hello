import { Head, Link } from '@inertiajs/react';

import Layout from '../componentes/Layout';
import type { FaseDoJogo } from '../tipos';

interface Props {
    fase: FaseDoJogo;
    /** '/viagem/N' (viagem ou ponte) ou '/final'. */
    proxima: string;
}

export default function Fase({ fase, proxima }: Props) {
    return (
        <Layout>
            <Head title={`Fase ${fase.numero}`} />
            <h1>
                {fase.arquivo} · {fase.ano} · {fase.linguagem}
            </h1>
            <ol>
                {fase.tarefas.map((t) => (
                    <li key={t.id}>
                        <strong>{t.nome}</strong>
                        <p className="suave">{t.desc}</p>
                    </li>
                ))}
            </ol>
            <Link href={proxima} className="botao secundario">
                {proxima === '/final' ? 'Ver o final' : 'Viajar para a próxima época'}
            </Link>
        </Layout>
    );
}
