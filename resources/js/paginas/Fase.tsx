import { Head, Link } from '@inertiajs/react';

import Layout from '../componentes/Layout';
import type { FaseDoJogo } from '../tipos';

interface Props {
    fase: FaseDoJogo;
    total: number;
}

export default function Fase({ fase, total }: Props) {
    const proxima = fase.numero < total ? `/viagem/${fase.numero}` : '/final';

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
                {fase.numero < total ? 'Viajar para a próxima época' : 'Ver o final'}
            </Link>
        </Layout>
    );
}
