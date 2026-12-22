import { Head, Link } from '@inertiajs/react';

import Layout from '../componentes/Layout';

export default function Final() {
    return (
        <Layout>
            <Head title="Final" />
            <h1>hello, world</h1>
            <p className="suave">O final do jogo entra aqui.</p>
            <Link href="/" className="botao secundario">
                Voltar ao início
            </Link>
        </Layout>
    );
}
