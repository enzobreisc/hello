import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';

import { palcoDoFinal } from '../cutscenes/final';
import { CenaDeRoteiro } from '../dialogos';
import type { ProgressoSalvo, Roteiro } from '../dialogos';
import { useReduzirMovimento } from '../tema';
import type { PropsCompartilhadas } from '../tipos';
import FimDoPasseio from './FimDoPasseio';

export default function Final({ roteiro, progresso, passeio = null }: { roteiro: Roteiro; progresso: ProgressoSalvo | null; passeio?: { primeira: string | null } | null }) {
    const [passeioAcabou, setPasseioAcabou] = useState(false);
    const reduzirMovimento = useReduzirMovimento();
    const { jogador } = usePage<PropsCompartilhadas>().props;

    // Quem chega do Passeio (`?passeio=1`) vê a ponte para o jogo no fim da cena, em vez de voltar ao início.
    if (passeio && passeioAcabou) return <FimDoPasseio primeira={passeio.primeira} />;

    return (
        <div className="cena-tela">
            <Head title="Final" />
            <CenaDeRoteiro
                key={roteiro.id}
                roteiro={roteiro}
                palco={palcoDoFinal}
                progresso={progresso}
                reduzirMovimento={reduzirMovimento}
                salvarProgresso={jogador !== null}
                rotuloFinal="Voltar ao início"
                // Sem semIda: a 'ida' do Final é a volta pelas seis épocas até as molduras (pulável).
                onFim={() => (passeio ? setPasseioAcabou(true) : router.visit('/'))}
            />
        </div>
    );
}
