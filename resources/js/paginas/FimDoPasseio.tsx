import './passeio.css';

import { Head, Link } from '@inertiajs/react';
import { useEffect, useRef } from 'react';

/**
 * A tela de fim do Passeio: a ponte para o jogo. Diz em português claro que o Passeio é leitura e não pontua
 * e leva ao modo Fácil. Só links: não grava nada, e o Passeio continua inteiro para reler.
 */
export default function FimDoPasseio({ primeira }: { primeira: string | null }) {
    const titulo = useRef<HTMLHeadingElement>(null);

    // Quem vem da cena do final cai direto no título (teclado e leitor de tela).
    useEffect(() => {
        titulo.current?.focus();
    }, []);

    return (
        <div className="fase passeio passeio-fim" data-epoca="2026">
            <Head title="Fim do Passeio" />
            <main className="passeio-corpo">
                <section className="passeio-titulo" aria-labelledby="fim-passeio-h1">
                    <p className="passeio-arquivo">hello · Passeio concluído</p>
                    <h1 id="fim-passeio-h1" ref={titulo} tabIndex={-1}>
                        Você chegou ao fim do Passeio
                    </h1>
                    <p>Você viu as seis épocas da programação, lendo o código pronto e o que cada parte faz.</p>
                </section>

                <section className="passeio-explica passeio-fim-caixa" aria-label="O que vem agora">
                    <h2>O Passeio é só leitura</h2>
                    <p>
                        Nele você não digita nada, e por isso ele não vale pontos nem entra no ranking. As tarefas que você abriu no Passeio passam a contar como feitas com ajuda: se você resolvê-las no jogo, elas valem 0 ponto. As outras tarefas valem normalmente.
                    </p>
                    <h2>Que tal tentar de verdade?</h2>
                    <p>No modo Fácil você escreve o código com o jogo ao lado: pistas grátis, passo a passo e a solução comentada se travar.</p>
                    <div className="passeio-acoes">
                        <Link href="/modo?sugerido=facil" className="passeio-botao">
                            Jogar no modo Fácil
                        </Link>
                        <Link href="/modo" className="passeio-botao secundario">
                            Ver os outros modos
                        </Link>
                    </div>
                    {primeira && (
                        <p className="passeio-volta">
                            <Link href={`/passeio/${primeira}`}>Reler o Passeio desde o começo</Link>
                        </p>
                    )}
                </section>
            </main>
        </div>
    );
}
