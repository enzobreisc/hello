import { createContext, useContext, useEffect, useRef } from 'react';

import type { PalcoProps } from '../cutscenes/palco';

/** Dados da viagem em curso, para palcos que queiram mostrar anos e lugar. */
export interface DadosDaViagem {
    deAno: number;
    paraAno: number;
    saidaLocal: string;
    chegadaLocal: string;
}

export const ContextoDaViagem = createContext<DadosDaViagem | null>(null);

const DURACAO_DA_IDA_MS = 3200;

/**
 * Palco provisório: fundo de cena, o lugar e, na 'ida', os anos com uma barra de progresso.
 * Cumpre o contrato de cutscenes/palco.ts (chama onIdaFim, respeita reduzirMovimento) até
 * cada viagem ter o seu palco em cutscenes/cenas.ts.
 */
export default function PalcoPadrao({ cena, evento, reduzirMovimento, onIdaFim }: PalcoProps) {
    const viagem = useContext(ContextoDaViagem);
    const ida = cena === 'ida';

    // O palco chama onIdaFim uma vez só, por tempo, por movimento reduzido ou pelo botão.
    const chamou = useRef(false);
    const fim = useRef(onIdaFim);
    useEffect(() => {
        fim.current = onIdaFim;
    });
    const terminarIda = () => {
        if (!chamou.current) {
            chamou.current = true;
            fim.current();
        }
    };

    useEffect(() => {
        if (!ida) {
            chamou.current = false;
            return;
        }
        if (reduzirMovimento) {
            terminarIda();
            return;
        }
        const t = setTimeout(terminarIda, DURACAO_DA_IDA_MS);
        return () => clearTimeout(t);
    }, [ida, reduzirMovimento]);

    const local = cena === 'saida' ? viagem?.saidaLocal : viagem?.chegadaLocal;
    const objeto = evento?.efeitos.find((e) => e.tipo === 'objeto');

    return (
        <div
            className="palco-padrao"
            role="img"
            aria-label={ida && viagem ? `Viagem de ${viagem.deAno} a ${viagem.paraAno}` : (local ?? 'Cena')}
            data-cena={cena}
        >
            {ida ? (
                <div className="palco-padrao__ida">
                    {viagem ? (
                        <p className="palco-padrao__anos">
                            {viagem.deAno} <span aria-hidden="true">→</span> {viagem.paraAno}
                        </p>
                    ) : null}
                    <div className="palco-padrao__trilho" aria-hidden="true">
                        <div className="palco-padrao__barra" style={reduzirMovimento ? { width: '100%', animation: 'none' } : undefined} />
                    </div>
                    <button type="button" className="palco-padrao__pular" onClick={terminarIda}>
                        Pular viagem
                    </button>
                </div>
            ) : (
                <>
                    {viagem && cena !== 'cartoes' ? (
                        <p className="palco-padrao__ano">{cena === 'saida' ? viagem.deAno : viagem.paraAno}</p>
                    ) : null}
                    {local ? <p className="palco-padrao__local">{local}</p> : null}
                    {objeto ? <p className="palco-padrao__objeto">{objeto.valor}</p> : null}
                </>
            )}
        </div>
    );
}
