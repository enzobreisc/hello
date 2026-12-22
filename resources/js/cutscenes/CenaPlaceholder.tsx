import type { CenaProps } from './CenaProps';

/** Cena provisória. Cada viagem real substitui o seu componente em cenas.ts. */
export default function CenaPlaceholder({ onFim, reduzirMovimento }: CenaProps) {
    return (
        <div role="img" aria-label="Cena da viagem (provisória)">
            <p className="suave">Cena provisória{reduzirMovimento ? ' (movimento reduzido)' : ''}.</p>
            <button type="button" className="botao" onClick={onFim}>
                Continuar
            </button>
        </div>
    );
}
