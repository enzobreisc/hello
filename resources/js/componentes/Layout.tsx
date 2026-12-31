import { Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import type { ReactNode } from 'react';

import AvisoDeConquista from '../conquistas/AvisoDeConquista';
import type { PropsCompartilhadas } from '../tipos';
import './conta.css';

/** Repositório público do jogo: as páginas e o rodapé apontam para ele. */
export const REPOSITORIO = 'https://github.com/enzobreisc/hello';

/**
 * `larga`: a tela de início, com a mesa de 1985 ao lado, usa a largura de 1240 px; as demais ficam em 960.
 * `epoca`: telas de época (fase, viagem) usam o mesmo cabeçalho, mas sem a moldura B (grade, botões de 44 px)
 * e sem o rodapé: a tela da fase não pode rolar.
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
    const { jogador, aviso, escritorio_ligado: escritorioLigado } = usePage<PropsCompartilhadas & { aviso?: string | null; escritorio_ligado?: boolean }>().props;
    const [menuAberto, setMenuAberto] = useState(false);
    const caminho = typeof window === 'undefined' ? '/' : window.location.pathname;
    const classes = ['palco', larga && 'palco-larga', !epoca && 'moldura'].filter(Boolean).join(' ');

    /** Link da página atual: marcado com aria-current="page" e com a classe `atual` (destaque no menu). */
    const paginaAtual = (href: string) => (caminho === href ? 'page' : undefined);
    const classeAtual = (href: string) => (caminho === href ? 'botao secundario atual' : 'botao secundario');

    return (
        <div className={classes}>
            <header className="topo">
                <Link href="/" className="marca" aria-current={paginaAtual('/')}>
                    hello<span>.*</span>
                </Link>
                <button
                    type="button"
                    className="menu-botao botao secundario"
                    aria-expanded={menuAberto}
                    aria-controls="menu-conta"
                    onClick={() => setMenuAberto((aberto) => !aberto)}
                >
                    Menu
                </button>
                <nav id="menu-conta" aria-label="Conta" className={`suave${menuAberto ? ' aberto' : ''}`}>
                    {jogador && <span className="quem">{jogador.visitante ? 'Visitante' : (jogador.nome ?? 'Jogador')}</span>}
                    <Link href="/ranking" className={classeAtual('/ranking')} aria-current={paginaAtual('/ranking')}>
                        Ranking
                    </Link>
                    {escritorioLigado === true && (
                        <Link href="/conquistas" className={classeAtual('/conquistas')} aria-current={paginaAtual('/conquistas')}>
                            Conquistas
                        </Link>
                    )}
                    {jogador && !jogador.visitante && (
                        <>
                            <Link href="/perfil" className={classeAtual('/perfil')} aria-current={paginaAtual('/perfil')}>
                                Perfil
                            </Link>
                            <button type="button" className="botao secundario" onClick={() => router.post('/sair')}>
                                Sair
                            </button>
                        </>
                    )}
                    {(!jogador || jogador.visitante) && (
                        <>
                            {caminho !== '/entrar' && (
                                <Link href="/entrar" className="botao secundario" aria-current={paginaAtual('/entrar')}>
                                    Entrar
                                </Link>
                            )}
                            {caminho !== '/conta/criar' && (
                                <Link href="/conta/criar" className="botao">
                                    Criar conta
                                </Link>
                            )}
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
            {escritorioLigado === true && <AvisoDeConquista />}
            {!epoca && (
                <footer className="rodape-site">
                    <nav aria-label="Sobre o jogo">
                        <Link href="/spec" aria-current={paginaAtual('/spec')}>
                            Especificação
                        </Link>
                        <Link href="/status" aria-current={paginaAtual('/status')}>
                            Status
                        </Link>
                        <a href={REPOSITORIO} target="_blank" rel="noreferrer">
                            Código no GitHub
                        </a>
                        <a href={`${REPOSITORIO}/issues`} target="_blank" rel="noreferrer">
                            Contato (issues)
                        </a>
                        <a href={`${REPOSITORIO}/blob/main/LICENSE`} target="_blank" rel="noreferrer">
                            Licença MIT
                        </a>
                    </nav>
                </footer>
            )}
        </div>
    );
}
