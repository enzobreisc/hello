import { useId, useState } from 'react';

import type { ModoDeJogo, ResumoDePistas } from '../tipos';

interface Props {
    dicas: ResumoDePistas;
    erro: string | null;
    onLiberar: () => Promise<void>;
    /** O modo da tarefa: Fácil libera na hora e de graça, Normal confirma o custo, Difícil não tem pistas. */
    modo?: ModoDeJogo;
}

/** Quantas tentativas ainda faltam antes de a próxima pista abrir (regra do servidor: nível N exige N tentativas). */
export function tentativasQueFaltam(dicas: ResumoDePistas): number {
    return dicas.proxima ? Math.max(0, dicas.proxima.nivel - dicas.tentativas) : 0;
}

/** Pistas em três níveis, uma por vez e com confirmação, porque cada uma desconta pontos. */
export default function Pistas({ dicas, erro, onLiberar, modo = 'normal' }: Props) {
    const [confirmando, setConfirmando] = useState(false);
    const [liberando, setLiberando] = useState(false);
    const idConfirmacao = useId();

    // Difícil: sem pistas, e nem o botão aparece.
    if (modo === 'dificil' || dicas.total === 0) {
        return null;
    }

    const livre = modo === 'facil';
    const faltam = livre ? 0 : tentativasQueFaltam(dicas);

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
                            <strong>{p.rotulo}</strong> <span className="suave">{p.custo > 0 ? `(−${p.custo} pontos)` : '(grátis)'}</span>
                            <p>{p.texto}</p>
                        </li>
                    ))}
                </ol>
            )}
            {dicas.proxima && !confirmando && (
                <>
                    <button type="button" className="botao-era vazado botao-pista" onClick={livre ? liberar : () => setConfirmando(true)} disabled={faltam > 0 || liberando} aria-describedby={faltam > 0 ? idConfirmacao : undefined}>
                        {livre ? `Ver pista grátis: ${dicas.proxima.rotulo.toLowerCase()}` : `Pedir pista: ${dicas.proxima.rotulo.toLowerCase()}`}
                    </button>
                    {faltam > 0 && (
                        <p id={idConfirmacao} className="suave pista-aviso">
                            {faltam === 1 ? 'Envie mais uma tentativa antes de pedir esta pista.' : `Envie mais ${faltam} tentativas antes de pedir esta pista.`}
                        </p>
                    )}
                </>
            )}
            {!livre && dicas.proxima && confirmando && (
                <div className="pista-confirmar" role="group" aria-label="Confirmar pista">
                    <p>
                        <strong>{dicas.proxima.rotulo}</strong> desconta {dicas.proxima.custo} pontos desta tarefa. Liberar?
                    </p>
                    <div className="pista-botoes">
                        <button type="button" className="botao-era botao-pista" onClick={liberar} disabled={liberando} autoFocus>
                            {liberando ? 'Liberando…' : `Liberar (−${dicas.proxima.custo})`}
                        </button>
                        <button type="button" className="botao-era vazado botao-pista" onClick={() => setConfirmando(false)} disabled={liberando}>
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
            {livre && <p className="suave pista-gasto">No modo Fácil as pistas são grátis e você pode pedir quantas quiser.</p>}
            {dicas.gasto > 0 && <p className="suave pista-gasto">Gasto em pistas nesta tarefa: {dicas.gasto} pontos.</p>}
        </section>
    );
}
