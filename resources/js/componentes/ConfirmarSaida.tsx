import { Link, router } from '@inertiajs/react';
import { useEffect, useRef } from 'react';

import './conta.css';

interface Props {
    onCancelar: () => void;
}

/**
 * Visitante clicou em "Sair": sem conta não há como voltar, então sair apaga o progresso. O foco começa no
 * caminho seguro ("criar conta para guardar"), Esc cancela, Tab fica preso no diálogo e o foco volta a quem abriu.
 */
export default function ConfirmarSaida({ onCancelar }: Props) {
    const caixa = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const anterior = document.activeElement as HTMLElement | null;
        caixa.current?.querySelector<HTMLElement>('[data-seguro]')?.focus();
        return () => anterior?.focus?.();
    }, []);

    const teclado = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            onCancelar();
            return;
        }
        if (e.key === 'Tab' && caixa.current) {
            const itens = caixa.current.querySelectorAll<HTMLElement>('button, [href]');
            if (itens.length === 0) return;
            const primeiro = itens[0];
            const ultimo = itens[itens.length - 1];
            if (e.shiftKey && document.activeElement === primeiro) {
                e.preventDefault();
                ultimo.focus();
            } else if (!e.shiftKey && document.activeElement === ultimo) {
                e.preventDefault();
                primeiro.focus();
            }
        }
    };

    return (
        <div className="confirma-fundo" onKeyDown={teclado}>
            <div ref={caixa} className="confirma" role="alertdialog" aria-modal="true" aria-labelledby="confirma-titulo" aria-describedby="confirma-texto">
                <h2 id="confirma-titulo">Sair apaga o seu progresso</h2>
                <p id="confirma-texto">
                    Você está jogando como visitante, sem conta. Se sair, as tarefas e as tentativas deste navegador são apagadas do servidor e não
                    dá para recuperar. Para guardar tudo, crie uma conta antes de sair.
                </p>
                <div className="conta-acoes">
                    <Link href="/conta/criar" className="botao" data-seguro>
                        Criar conta para guardar
                    </Link>
                    <button type="button" className="botao secundario" onClick={onCancelar}>
                        Continuar jogando
                    </button>
                </div>
                <button type="button" className="botao perigo" onClick={() => router.post('/sair', { apagar: true })}>
                    Sair e apagar o progresso
                </button>
            </div>
        </div>
    );
}
