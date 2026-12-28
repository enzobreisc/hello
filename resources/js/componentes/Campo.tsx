import { useEffect, useId, useRef } from 'react';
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
    const ref = useRef<HTMLInputElement>(null);

    // Erro novo: o foco vai para o primeiro campo inválido da página (o de cima), não para o último a falhar.
    useEffect(() => {
        if (erro && document.querySelector('[aria-invalid="true"]') === ref.current) ref.current?.focus();
    }, [erro]);

    return (
        <div className="campo">
            <label htmlFor={id}>{rotulo}</label>
            <input
                {...resto}
                ref={ref}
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
