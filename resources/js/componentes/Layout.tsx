import { Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import type { ReactNode } from 'react';

import type { PropsCompartilhadas } from '../tipos';
import ConfirmarSaida from './ConfirmarSaida';
import './conta.css';

/**
 * `larga`: a tela de início, com a mesa de 1985 ao lado, usa a largura de 1240 px; as demais ficam em 960.
 * `epoca`: telas de época (fase, viagem) usam o mesmo cabeçalho, mas sem a moldura B (grade e botões de 44 px).
 */
export default function Layout({
    children,
    larga = false,
    epoca = false,
}: {
    children: ReactNode;
    larga?: boolean;
    epoca?: boolean;
}) {
    const { jogador, aviso } = usePage<PropsCompartilhadas & { aviso?: string | null }>().props;
    const [confirmando, setConfirmando] = useState(false);
    const classes = ['palco', larga && 'palco-larga', !epoca && 'moldura'].filter(Boolean).join(' ');

    return (
        <div className={classes}>
            <header className="topo">
                <Link href="/" className="marca">
                    hello<span>.*</span>
                </Link>
                <nav aria-label="Conta" className="suave">
                    {jogador && <span className="quem">{jogador.visitante ? 'Visitante' : (jogador.nome ?? 'Jogador')}</span>}
                    <Link href="/ranking" className="botao secundario">
                        Ranking
                    </Link>
                    {jogador ? (
                        <>
                            <Link href="/perfil" className="botao secundario">
                                Perfil
                            </Link>
                            {jogador.visitante && (
                                <>
                                    <Link href="/conta/criar" className="botao">
                                        Criar conta
                                    </Link>
                                    <Link href="/entrar" className="botao secundario">
                                        Entrar
                                    </Link>
                                </>
                            )}
                            <button
                                type="button"
                                className="botao secundario"
                                onClick={() => (jogador.visitante ? setConfirmando(true) : router.post('/sair'))}
                                aria-haspopup={jogador.visitante ? 'dialog' : undefined}
                            >
                                Sair
                            </button>
                        </>
                    ) : (
                        <>
                            <Link href="/entrar" className="botao secundario">
                                Entrar
                            </Link>
                            <Link href="/conta/criar" className="botao">
                                Criar conta
                            </Link>
                        </>
                    )}
                </nav>
            </header>
            {aviso && (
                <p className="aviso" role="status">
                    {aviso}
                </p>
            )}
            <main>{children}</main>
            {confirmando && <ConfirmarSaida onCancelar={() => setConfirmando(false)} />}
        </div>
    );
}
