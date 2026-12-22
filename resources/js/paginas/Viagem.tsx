import { Head, router, usePage } from '@inertiajs/react';

import { cenaDaViagem } from '../cutscenes/cenas';
import { CenaDeRoteiro, PalcoPadrao } from '../dialogos';
import type { ProgressoSalvo, Roteiro } from '../dialogos';
import { useReduzirMovimento } from '../tema';
import type { PropsCompartilhadas } from '../tipos';

export default function Viagem({
    numero,
    proxima,
    roteiro,
    progresso,
}: {
    /** Fase de onde o jogador sai. */
    numero: number;
    /** Fase para onde ele vai (pode pular fases na versão 1) e a linguagem dela. */
    proxima: { fase: number; linguagem: string | null };
    roteiro: Roteiro;
    progresso: ProgressoSalvo | null;
}) {
    const reduzirMovimento = useReduzirMovimento();
    const { jogador } = usePage<PropsCompartilhadas>().props;

    return (
        <div className="cena-tela">
            <Head title={`Viagem ${numero}`} />
            <CenaDeRoteiro
                key={roteiro.id}
                roteiro={roteiro}
                // Ponte da versão 1: ainda sem palco próprio.
                palco={roteiro.tipo === 'ponte' ? PalcoPadrao : cenaDaViagem(numero)}
                progresso={progresso}
                reduzirMovimento={reduzirMovimento}
                salvarProgresso={jogador !== null}
                rotuloFinal={proxima.linguagem ? `Começar ${proxima.linguagem}` : 'Continuar'}
                onFim={() => router.visit(`/fase/${proxima.fase}`)}
            />
        </div>
    );
}
