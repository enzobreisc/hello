import { Head, router, usePage } from '@inertiajs/react';

import { cenaDaViagem } from '../cutscenes/cenas';
import { CenaDeRoteiro } from '../dialogos';
import type { ProgressoSalvo, Roteiro } from '../dialogos';
import { useReduzirMovimento } from '../tema';
import type { PropsCompartilhadas } from '../tipos';

/** Linguagem da fase que a viagem N abre (a viagem N leva da fase N à N+1). */
const PROXIMA_LINGUAGEM: Record<number, string> = { 1: 'C', 2: 'PHP', 3: 'SQL', 4: 'JavaScript', 5: 'Markdown' };

export default function Viagem({
    numero,
    roteiro,
    progresso,
}: {
    numero: number;
    roteiro: Roteiro;
    progresso: ProgressoSalvo | null;
}) {
    const reduzirMovimento = useReduzirMovimento();
    const { jogador } = usePage<PropsCompartilhadas>().props;
    const linguagem = PROXIMA_LINGUAGEM[numero];

    return (
        <div className="cena-tela">
            <Head title={`Viagem ${numero}`} />
            <CenaDeRoteiro
                key={roteiro.id}
                roteiro={roteiro}
                palco={cenaDaViagem(numero)}
                progresso={progresso}
                reduzirMovimento={reduzirMovimento}
                salvarProgresso={jogador !== null}
                rotuloFinal={linguagem ? `Começar ${linguagem}` : 'Continuar'}
                onFim={() => router.visit(`/fase/${numero + 1}`)}
            />
        </div>
    );
}
