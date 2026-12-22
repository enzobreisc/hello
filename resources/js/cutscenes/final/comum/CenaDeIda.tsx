import { useMemo, useRef, type ReactNode } from 'react';

import Estagio from './Estagio';
import { escrever, Faixas, useIda, type RoteiroDaIda } from './ida';

export interface Legenda {
    /** Atualiza ano, extensão (com cor) e frase da faixa de baixo. */
    mostrar(ano: number, ext: string, cor: string, frase: string): void;
}

/**
 * Moldura de toda 'ida': estágio, faixas com ano e hello.ext, botão Pular e a
 * cortina dos fades do modo de movimento reduzido.
 */
export default function CenaDeIda({
    rotulo,
    reduzir,
    onIdaFim,
    fundo,
    criarRoteiro,
    inicio,
    children,
    sobre,
}: {
    rotulo: string;
    reduzir: boolean;
    onIdaFim(): void;
    fundo?: string;
    criarRoteiro: (legenda: Legenda) => RoteiroDaIda;
    inicio: { ano: number; ext: string; cor: string };
    children: ReactNode;
    sobre?: ReactNode;
}) {
    const raiz = useRef<HTMLDivElement>(null);
    const anoRef = useRef<HTMLDivElement>(null);
    const extRef = useRef<HTMLSpanElement>(null);
    const fraseRef = useRef<HTMLDivElement>(null);
    const roteiro = useMemo(() => {
        const legenda: Legenda = {
            mostrar(ano, ext, cor, frase) {
                escrever(anoRef.current, String(ano));
                escrever(extRef.current, ext);
                if (extRef.current && extRef.current.style.color !== cor) extRef.current.style.color = cor;
                escrever(fraseRef.current, frase);
            },
        };
        return criarRoteiro(legenda);
        // criarRoteiro é estático por palco
    }, []);
    const { cortina, progresso, pular } = useIda(raiz, roteiro, { reduzir, ativa: true, onFim: onIdaFim });

    return (
        <Estagio
            rotulo={rotulo}
            reacoes={null}
            reduzir={reduzir}
            fundo={fundo}
            reagir={false}
            raizRef={raiz}
            sobre={
                <>
                    {sobre}
                    <Faixas
                        anoRef={anoRef}
                        extRef={extRef}
                        fraseRef={fraseRef}
                        progresso={progresso}
                        anoInicial={inicio.ano}
                        extInicial={inicio.ext}
                        corInicial={inicio.cor}
                    />
                    <div ref={cortina} className="pp-apagar" aria-hidden="true" style={{ background: '#07090D', opacity: 0, transition: 'none' }} />
                </>
            }
            fora={
                <button type="button" className="pp-botao pp-pular" onClick={pular}>
                    Pular
                </button>
            }
        >
            {children}
        </Estagio>
    );
}
