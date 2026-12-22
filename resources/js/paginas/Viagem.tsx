import { Head, router } from '@inertiajs/react';

import Layout from '../componentes/Layout';
import { cenaDaViagem } from '../cutscenes/cenas';
import { useReduzirMovimento } from '../tema';

export default function Viagem({ numero }: { numero: number }) {
    const reduzirMovimento = useReduzirMovimento();
    const Cena = cenaDaViagem(numero);

    return (
        <Layout>
            <Head title={`Viagem ${numero}`} />
            <h1>Viagem {numero}</h1>
            {Cena ? (
                <Cena key={numero} reduzirMovimento={reduzirMovimento} onFim={() => router.visit(`/fase/${numero + 1}`)} />
            ) : (
                <p>Esta viagem não existe.</p>
            )}
        </Layout>
    );
}
