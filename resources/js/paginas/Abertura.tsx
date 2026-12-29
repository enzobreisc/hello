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
            {/* Título de página para o leitor de tela: a cena é arte, e o h1 não aparece na tela. */}
            <h1 style={{ position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 }}>
                Abertura: vitrine de loja de componentes
            </h1>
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
