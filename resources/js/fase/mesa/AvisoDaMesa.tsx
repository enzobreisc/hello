import './mesa.css';

import { Suspense, useEffect, useRef, useState } from 'react';

import { canalDaEra } from '../../canais/registro';
import { useReduzirMovimento } from '../../tema/useReduzirMovimento';
import type { EstadoDaMesa } from './useMesa';

/**
 * Quanto o aviso fica no canto. Ele cai sobre a lista de tarefas em todas as épocas; o que não foi lido continua no
 * selo de "Abrir a conversa".
 */
export const TEMPO_DO_AVISO = 6000;

/** O aviso de mensagem nova com o desenho da época, no canto da página do código. Ler abre a mesa nela. */
export default function AvisoDaMesa({ mesa }: { mesa: EstadoDaMesa }) {
    const reduzir = useReduzirMovimento();
    const [pausado, setPausado] = useState({ mouse: false, foco: false });
    const parado = pausado.mouse || pausado.foco;
    const dispensar = useRef(mesa.dispensarAviso);
    dispensar.current = mesa.dispensarAviso;
    const id = mesa.aviso?.id;

    // Conta do zero a cada aviso novo, e não conta enquanto o jogador está com o mouse ou o foco nele.
    useEffect(() => {
        if (!id || parado) return;
        const t = window.setTimeout(() => dispensar.current(), TEMPO_DO_AVISO);
        return () => window.clearTimeout(t);
    }, [id, parado]);

    if (!mesa.aviso) return null;
    const { Notificacao } = canalDaEra(mesa.era);

    return (
        <div
            className="mesa-aviso"
            data-epoca={mesa.era}
            key={mesa.aviso.id}
            onMouseEnter={() => setPausado((p) => ({ ...p, mouse: true }))}
            onMouseLeave={() => setPausado((p) => ({ ...p, mouse: false }))}
            onFocus={() => setPausado((p) => ({ ...p, foco: true }))}
            onBlur={() => setPausado((p) => ({ ...p, foco: false }))}
        >
            {/* O aviso só aparece quando o pacote da época chegou: um canto vazio por um instante não pisca nada. */}
            <Suspense fallback={null}>
                <Notificacao mensagem={mesa.aviso} reduzirMovimento={reduzir} onAbrir={(i) => mesa.abrirMesa(i)} onFechar={mesa.dispensarAviso} />
            </Suspense>
        </div>
    );
}
