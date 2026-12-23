import './mesa.css';

import { Suspense } from 'react';

import { canalDaEra } from '../../canais/registro';
import { useReduzirMovimento } from '../../tema/useReduzirMovimento';
import type { EstadoDaMesa } from './useMesa';

/** O aviso de mensagem nova com o desenho da época, no canto da página do código. Ler abre a mesa nela. */
export default function AvisoDaMesa({ mesa }: { mesa: EstadoDaMesa }) {
    const reduzir = useReduzirMovimento();
    if (!mesa.aviso) return null;
    const { Notificacao } = canalDaEra(mesa.era);

    return (
        <div className="mesa-aviso" data-epoca={mesa.era} key={mesa.aviso.id}>
            {/* O aviso só aparece quando o pacote da época chegou: um canto vazio por um instante não pisca nada. */}
            <Suspense fallback={null}>
                <Notificacao mensagem={mesa.aviso} reduzirMovimento={reduzir} onAbrir={(id) => mesa.abrirMesa(id)} onFechar={mesa.dispensarAviso} />
            </Suspense>
        </div>
    );
}
