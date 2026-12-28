import { useState } from 'react';

import Campo from './Campo';

interface Props {
    rotulo: string;
    valor: string;
    onChange: (valor: string) => void;
    erro?: string;
    ajuda?: string;
    autoComplete: 'new-password' | 'current-password';
    name?: string;
}

/** Campo de senha com "Mostrar senha": quem digita em tela pequena precisa conferir o que escreveu. */
export default function CampoDeSenha({ name = 'password', ...props }: Props) {
    const [visivel, setVisivel] = useState(false);

    return (
        <div>
            <Campo {...props} name={name} type={visivel ? 'text' : 'password'} required autoCapitalize="none" spellCheck={false} />
            <label className="mostrar">
                <input type="checkbox" checked={visivel} onChange={(e) => setVisivel(e.target.checked)} aria-label={`Mostrar senha: ${props.rotulo}`} />
                Mostrar senha
            </label>
        </div>
    );
}
