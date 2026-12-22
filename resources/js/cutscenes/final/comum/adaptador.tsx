import type { ComponentType } from 'react';

import type { CenaProps } from '../../CenaProps';
import type { PalcoProps } from '../../palco';

/**
 * Enquanto o motor de diálogo não monta o palco inteiro, a página de viagem usa
 * só a animação de 'ida' como cena (contrato CenaProps de cenas.ts).
 */
export function criarCena(Palco: ComponentType<PalcoProps>, rotulo: string): ComponentType<CenaProps> {
    function Cena({ onFim, reduzirMovimento }: CenaProps) {
        return (
            <div style={{ position: 'relative', width: '100%', aspectRatio: '1280 / 800' }} aria-label={rotulo}>
                <div style={{ position: 'absolute', inset: 0 }}>
                    <Palco cena="ida" evento={null} reduzirMovimento={reduzirMovimento} onIdaFim={onFim} />
                </div>
            </div>
        );
    }
    Cena.displayName = `Cena(${rotulo})`;
    return Cena;
}
