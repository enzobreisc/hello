import { Head, router, usePage } from '@inertiajs/react';
import { Suspense } from 'react';

import { PALCOS_DAS_PONTES, palcoDaViagemSobDemanda } from '../cutscenes/sobDemanda';
import { CenaDeRoteiro, PalcoPadrao } from '../dialogos';
import type { ProgressoSalvo, Roteiro } from '../dialogos';
import { useReduzirMovimento } from '../tema';
import type { PropsCompartilhadas } from '../tipos';

export default function Viagem({
    numero,
    proxima,
    roteiro,
    progresso,
    passeio = false,
}: {
    /** Fase de onde o jogador sai. */
    numero: number;
    /** Fase para onde ele vai (pode pular fases na versão 1) e a linguagem dela. */
    proxima: { fase: number; linguagem: string | null };
    roteiro: Roteiro;
    progresso: ProgressoSalvo | null;
    /** Vindo do Passeio: ao fim da cena volta à trilha de leitura, e não à fase. */
    passeio?: boolean;
}) {
    const reduzirMovimento = useReduzirMovimento();
    const { jogador } = usePage<PropsCompartilhadas>().props;

    return (
        <div className="cena-tela">
            <Head title={`Viagem ${numero}`} />
            {/* Enquanto o palco desce, a tela fica no fundo escuro das cenas, o mesmo do primeiro quadro. */}
            <Suspense fallback={<div className="cena-espera" aria-busy="true" aria-label="Preparando a cena" />}>
                <CenaDeRoteiro
                    key={roteiro.id}
                    roteiro={roteiro}
                    palco={roteiro.tipo === 'ponte' ? (PALCOS_DAS_PONTES[roteiro.id] ?? PalcoPadrao) : palcoDaViagemSobDemanda(numero)}
                    progresso={progresso}
                    reduzirMovimento={reduzirMovimento}
                    salvarProgresso={jogador !== null}
                    rotuloFinal={passeio ? 'Continuar o Passeio' : proxima.linguagem ? `Começar ${proxima.linguagem}` : 'Continuar'}
                    onFim={() => router.visit(passeio ? '/passeio' : `/fase/${proxima.fase}`)}
                />
            </Suspense>
        </div>
    );
}
