import { useId } from 'react';

import type { ModoDeJogo } from '../tipos';
import type { Jogo } from './useJogo';
import { MODOS, MULTIPLICADOR_DO_MODO, RESUMO_DO_MODO, ROTULO_DO_MODO } from './modos';

/** O selo do modo desta tarefa: o servidor é quem diz qual vale. */
export function SeloDoModo({ modo }: { modo: ModoDeJogo }) {
    return (
        <span className={`selo-modo selo-modo-${modo}`} title={RESUMO_DO_MODO[modo]}>
            <span className="visualmente-oculto">Modo </span>
            {ROTULO_DO_MODO[modo]} <span aria-hidden="true">· {MULTIPLICADOR_DO_MODO[modo]}</span>
            <span className="visualmente-oculto">, pontos {MULTIPLICADOR_DO_MODO[modo].replace('x', 'vezes ')}</span>
        </span>
    );
}

/**
 * Selo e seletor discreto. Trocar de modo vale entre tarefas e entre etapas, nunca no meio de uma etapa
 * já iniciada: o servidor recusa, e aqui o seletor fica desligado com o motivo à vista.
 */
export default function BarraDoModo({ jogo, compacta = false }: { jogo: Jogo; /** Na barra superior da casca: os avisos caem para baixo da barra. */ compacta?: boolean }) {
    const idAjuda = useId();
    const tarefaFeita = jogo.progressoDe(jogo.tarefa.id).concluida;
    const travado = jogo.travado && !tarefaFeita;
    // Já concluída, o seletor vale para as próximas tarefas e o selo mostra o modo em que ela valeu.
    const valor = tarefaFeita ? jogo.preferencia : jogo.modo;

    return (
        <div className={compacta ? 'barra-modo barra-modo-compacta' : 'barra-modo'}>
            <SeloDoModo modo={tarefaFeita ? (jogo.progressoDe(jogo.tarefa.id).modo ?? jogo.modo) : jogo.modo} />
            <label className="barra-modo-troca" title={travado ? 'Esta etapa já começou: vença a etapa para trocar de modo.' : undefined}>
                <span className="suave">Trocar de modo</span>
                <select value={valor} onChange={(e) => void jogo.trocarModo(e.target.value as ModoDeJogo)} disabled={travado || jogo.enviando} aria-describedby={travado || jogo.modoErro ? idAjuda : undefined}>
                    {MODOS.map((m) => (
                        <option key={m} value={m}>
                            {ROTULO_DO_MODO[m]}
                        </option>
                    ))}
                </select>
            </label>
            {travado && (
                <p id={idAjuda} className="suave barra-modo-aviso">
                    Esta etapa já começou: vença a etapa para trocar de modo.
                </p>
            )}
            {jogo.modoErro && (
                <p id={idAjuda} className="aviso-erro barra-modo-aviso" role="alert">
                    {jogo.modoErro}
                </p>
            )}
        </div>
    );
}
