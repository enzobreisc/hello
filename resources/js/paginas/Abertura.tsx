import { Head, Link } from '@inertiajs/react';

import Layout from '../componentes/Layout';

export default function Abertura() {
    return (
        <Layout>
            <Head title="Abertura" />
            <h1>1984</h1>
            <p className="suave">A abertura do jogo entra aqui. Por enquanto, siga para a primeira época.</p>
            <Link href="/fase/1" className="botao">
                Ir para 1985
            </Link>
        </Layout>
    );
}
