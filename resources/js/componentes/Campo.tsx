import { useId } from 'react';
import type { InputHTMLAttributes } from 'react';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'onChange' | 'value'> {
    rotulo: string;
    valor: string;
    onChange: (valor: string) => void;
    erro?: string;
    ajuda?: string;
}

/** Campo de formulário com rótulo, ajuda e erro ligados ao input (leitor de tela lê os três). */
export default function Campo({ rotulo, valor, onChange, erro, ajuda, ...resto }: Props) {
    const id = useId();
    const idAjuda = `${id}-ajuda`;
    const idErro = `${id}-erro`;
    const descricao = [ajuda ? idAjuda : null, erro ? idErro : null].filter(Boolean).join(' ') || undefined;

    return (
        <div className="campo">
            <label htmlFor={id}>{rotulo}</label>
            <input
                {...resto}
                id={id}
                value={valor}
                onChange={(e) => onChange(e.target.value)}
                aria-invalid={erro ? true : undefined}
                aria-describedby={descricao}
            />
            {ajuda && (
                <span id={idAjuda} className="ajuda">
                    {ajuda}
                </span>
            )}
            {erro && (
                <span id={idErro} className="erro" role="alert">
                    {erro}
                </span>
            )}
        </div>
    );
}
