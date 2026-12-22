import { Link, router, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

import type { PropsCompartilhadas } from '../tipos';

export default function Layout({ children }: { children: ReactNode }) {
    const { jogador } = usePage<PropsCompartilhadas>().props;

    return (
        <div className="palco">
            <header className="topo">
                <Link href="/" className="marca">
                    hello<span>.*</span>
                </Link>
                <nav aria-label="Conta" className="suave">
                    {jogador ? (
                        <>
                            <span>{jogador.visitante ? 'Visitante' : (jogador.nome ?? 'Jogador')}</span>{' '}
                            <button type="button" className="botao secundario" onClick={() => router.post('/sair')}>
                                Sair
                            </button>
                        </>
                    ) : (
                        <span>Sem jogador</span>
                    )}
                </nav>
            </header>
            <main>{children}</main>
        </div>
    );
}
