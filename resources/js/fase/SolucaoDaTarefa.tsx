import { useState } from 'react';

import type { SolucaoComentada } from '../tipos';

interface Props {
    /** Quantas tentativas que não passaram já houve nesta etapa. */
    falhas: number;
    /** Falhas necessárias para abrir (5). */
    minimo?: number;
    disponivel: boolean;
    comAjuda: boolean;
    solucao: SolucaoComentada | null;
    erro: string | null;
    onVer: () => Promise<void>;
}

/** "Ver solução comentada": só no Fácil, só depois de 5 falhas, e só com confirmação, porque a tarefa passa a valer 0 ponto. */
export default function SolucaoDaTarefa({ falhas, minimo = 5, disponivel, comAjuda, solucao, erro, onVer }: Props) {
    const [confirmando, setConfirmando] = useState(false);
    const [abrindo, setAbrindo] = useState(false);

    const ver = async () => {
        setAbrindo(true);
        try {
            await onVer();
        } finally {
            setAbrindo(false);
            setConfirmando(false);
        }
    };

    return (
        <section className="solucao-ajuda" aria-label="Solução comentada">
            <h3>Solução comentada</h3>
            {solucao ? (
                <>
                    <p className="aviso aviso-info">{solucao.aviso}</p>
                    <pre className="solucao-codigo">
                        <code>{solucao.solucao}</code>
                    </pre>
                </>
            ) : !disponivel ? (
                <p className="suave">
                    {comAjuda ? 'Esta tarefa já conta como feita com ajuda (você abriu a solução comentada ou o Passeio).' : falhas >= minimo ? 'Esta etapa ainda não tem solução comentada. As pistas são grátis e o guia da linguagem está à mão: use os dois.' : `Travou? Depois de ${minimo} tentativas que não passem na mesma etapa, a solução comentada abre aqui. Até lá, as pistas são grátis. Falhas nesta etapa: ${Math.min(falhas, minimo)} de ${minimo}.`}
                </p>
            ) : confirmando ? (
                <div className="pista-confirmar" role="group" aria-label="Confirmar a solução comentada">
                    <p>
                        Ver a solução marca esta tarefa como <strong>feita com ajuda</strong>: ela não rende pontos e fica fora do ranking. Ver mesmo assim?
                    </p>
                    <div className="pista-botoes">
                        <button type="button" className="botao-era botao-pista" onClick={ver} disabled={abrindo} autoFocus>
                            {abrindo ? 'Abrindo…' : 'Ver a solução'}
                        </button>
                        <button type="button" className="botao-era vazado botao-pista" onClick={() => setConfirmando(false)} disabled={abrindo}>
                            Cancelar
                        </button>
                    </div>
                </div>
            ) : (
                <>
                    <p className="suave">Você tentou {falhas} vezes nesta etapa. Se quiser, dá para ver a solução comentada.</p>
                    <button type="button" className="botao-era vazado botao-pista" onClick={() => setConfirmando(true)}>
                        Ver solução comentada
                    </button>
                </>
            )}
            {erro && (
                <p className="aviso-erro" role="alert">
                    {erro}
                </p>
            )}
        </section>
    );
}
