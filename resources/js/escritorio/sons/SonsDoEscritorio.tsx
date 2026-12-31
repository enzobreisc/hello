import './sons.css';

import { useEffect, useState } from 'react';

import { useReduzirMovimento } from '../../tema/useReduzirMovimento';
import { useSomLigado } from '../../cutscenes/comum/som';
import { aoSurgirSelo } from './emissor';
import type { Selo } from './tipos';
import { useSonsDoEscritorio } from './useSonsDoEscritorio';
import type { EntradaDosSons } from './useSonsDoEscritorio';

const DURACAO_MS = 3200;

/**
 * Os sons do escritório e os selos visuais: um selinho "♪ Telefone tocando" aparece sempre que algo soaria, com o som
 * ligado ou mudo. É só texto da tela (o aviso falado já existe na região de anúncios do escritório, por isso o selo
 * é `aria-hidden`). Com `prefers-reduced-motion` o selo não anima.
 */
export default function SonsDoEscritorio({ ano, ...entrada }: { ano: number } & EntradaDosSons) {
    useSonsDoEscritorio(ano, entrada);
    const reduzir = useReduzirMovimento();
    const ligado = useSomLigado();
    const [selo, setSelo] = useState<Selo | null>(null);

    useEffect(() => aoSurgirSelo(setSelo), []);
    useEffect(() => {
        if (!selo) return;
        const t = window.setTimeout(() => setSelo(null), DURACAO_MS);
        return () => window.clearTimeout(t);
    }, [selo]);

    if (!selo) return null;
    return (
        <div key={selo.id} className="esc-selo" data-som={ligado ? 'ligado' : 'mudo'} data-reduzir={reduzir || undefined} aria-hidden="true">
            <span className="esc-selo-nota">♪</span>
            {selo.texto}
            {!ligado && <small> · som desligado</small>}
        </div>
    );
}
