import type { ComponentType } from 'react';

import type { CenaProps } from '../../CenaProps';
import type { Palco } from '../../palco';

/**
 * Adaptador para o contrato antigo de `cenas.ts` (CenaProps): mostra só a animação de 'ida'
 * e chama `onFim` quando ela termina ou é pulada. O motor de diálogo usa o `Palco` completo.
 */
export function comoCena(P: Palco, nome: string): ComponentType<CenaProps> {
    function Cena({ onFim, reduzirMovimento }: CenaProps) {
        return <P cena="ida" evento={null} reduzirMovimento={reduzirMovimento} onIdaFim={onFim} />;
    }
    Cena.displayName = `Cena(${nome})`;
    return Cena;
}
