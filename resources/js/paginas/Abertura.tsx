import { Head, router, usePage } from '@inertiajs/react';

import { EsperaPorDemora, palcoDaAbertura } from '../cutscenes/abertura';
import { CenaDeRoteiro } from '../dialogos';
import type { ProgressoSalvo, Roteiro } from '../dialogos';
import { useReduzirMovimento } from '../tema';
import type { PropsCompartilhadas } from '../tipos';

export default function Abertura({
    roteiro,
    progresso,
    primeiraFase,
}: {
    roteiro: Roteiro;
    progresso: ProgressoSalvo | null;
    primeiraFase: number;
}) {
    const reduzirMovimento = useReduzirMovimento();
    const { jogador } = usePage<PropsCompartilhadas>().props;

    return (
        <div className="cena-tela">
            <Head title="Abertura" />
            <CenaDeRoteiro
                key={roteiro.id}
                roteiro={roteiro}
                palco={palcoDaAbertura}
                progresso={progresso}
                reduzirMovimento={reduzirMovimento}
                salvarProgresso={jogador !== null}
                rotuloFinal="Começar Assembly"
                onFim={() => router.visit(`/fase/${primeiraFase}`)}
            />
            {/* O servidor do plano gratuito dorme: se a próxima página demorar, o PC de 1985 conta a memória até ela chegar. */}
            <EsperaPorDemora reduzirMovimento={reduzirMovimento} />
        </div>
    );
}
