import { Link } from '@inertiajs/react';

import { useEscritorioDaFase } from './contexto';

/**
 * O "Fechar a fase" da página do código. Com o escritório ligado a viagem é o clique na porta, então o botão leva de
 * volta ao escritório; sem ele (o padrão), é o link de sempre para a viagem.
 */
export default function FecharAFase({ proxima, rotulo, classe }: { proxima: string; rotulo: string; classe: string }) {
    const escritorio = useEscritorioDaFase();
    if (escritorio) {
        return (
            <button type="button" className={classe} onClick={escritorio.irAoEscritorio}>
                Ir à porta do escritório
            </button>
        );
    }
    return (
        <Link href={proxima} className={classe}>
            {rotulo}
        </Link>
    );
}
