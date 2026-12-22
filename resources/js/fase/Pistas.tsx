import { useId, useState } from 'react';

import type { ResumoDePistas } from '../tipos';

interface Props {
    dicas: ResumoDePistas;
    erro: string | null;
    onLiberar: () => Promise<void>;
}

/** Quantas tentativas ainda faltam antes de a próxima pista abrir (regra do servidor: nível N exige N tentativas). */
export function tentativasQueFaltam(dicas: ResumoDePistas): number {
    return dicas.proxima ? Math.max(0, dicas.proxima.nivel - dicas.tentativas) : 0;
}

/** Pistas em três níveis, uma por vez e com confirmação, porque cada uma desconta pontos. */
export default function Pistas({ dicas, erro, onLiberar }: Props) {
    const [confirmando, setConfirmando] = useState(false);
    const [liberando, setLiberando] = useState(false);
    const idConfirmacao = useId();

    if (dicas.total === 0) {
        return null;
    }

    const faltam = tentativasQueFaltam(dicas);

    const liberar = async () => {
        setLiberando(true);
        try {
            await onLiberar();
        } finally {
            setLiberando(false);
            setConfirmando(false);
        }
    };

    return (
        <section className="pistas" aria-label="Pistas">
            <h3>
                Pistas <span className="suave">{dicas.liberadas.length}/{dicas.total}</span>
            </h3>
            {dicas.liberadas.length > 0 && (
                <ol className="pistas-lista">
                    {dicas.liberadas.map((p) => (
                        <li key={p.nivel}>
                            <strong>{p.rotulo}</strong> <span className="suave">(−{p.custo} pontos)</span>
                            <p>{p.texto}</p>
                        </li>
                    ))}
                </ol>
            )}
            {dicas.proxima && !confirmando && (
                <>
                    <button type="button" className="botao-pista" onClick={() => setConfirmando(true)} disabled={faltam > 0} aria-describedby={faltam > 0 ? idConfirmacao : undefined}>
                        Pedir pista: {dicas.proxima.rotulo.toLowerCase()}
                    </button>
                    {faltam > 0 && (
                        <p id={idConfirmacao} className="suave pista-aviso">
                            {faltam === 1 ? 'Envie mais uma tentativa antes de pedir esta pista.' : `Envie mais ${faltam} tentativas antes de pedir esta pista.`}
                        </p>
                    )}
                </>
            )}
            {dicas.proxima && confirmando && (
                <div className="pista-confirmar" role="group" aria-label="Confirmar pista">
                    <p>
                        <strong>{dicas.proxima.rotulo}</strong> desconta {dicas.proxima.custo} pontos desta tarefa. Liberar?
                    </p>
                    <div className="pista-botoes">
                        <button type="button" className="botao-pista" onClick={liberar} disabled={liberando} autoFocus>
                            {liberando ? 'Liberando…' : `Liberar (−${dicas.proxima.custo})`}
                        </button>
                        <button type="button" className="botao-pista vazado" onClick={() => setConfirmando(false)} disabled={liberando}>
                            Cancelar
                        </button>
                    </div>
                </div>
            )}
            {erro && (
                <p className="aviso-erro" role="alert">
                    {erro}
                </p>
            )}
            {dicas.gasto > 0 && <p className="suave pista-gasto">Gasto em pistas nesta tarefa: {dicas.gasto} pontos.</p>}
        </section>
    );
}
