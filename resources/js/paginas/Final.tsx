import { Head, router, usePage } from '@inertiajs/react';

import { CenaDeRoteiro } from '../dialogos';
import type { ProgressoSalvo, Roteiro } from '../dialogos';
import { useReduzirMovimento } from '../tema';
import type { PropsCompartilhadas } from '../tipos';

export default function Final({ roteiro, progresso }: { roteiro: Roteiro; progresso: ProgressoSalvo | null }) {
    const reduzirMovimento = useReduzirMovimento();
    const { jogador } = usePage<PropsCompartilhadas>().props;

    return (
        <div className="cena-tela">
            <Head title="Final" />
            <CenaDeRoteiro
                key={roteiro.id}
                roteiro={roteiro}
                progresso={progresso}
                reduzirMovimento={reduzirMovimento}
                salvarProgresso={jogador !== null}
                rotuloFinal="Voltar ao início"
                semIda
                onFim={() => router.visit('/')}
            />
        </div>
    );
}
