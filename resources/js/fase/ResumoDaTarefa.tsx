import type { ModoDeJogo, ResumoDaTarefa as Resumo } from '../tipos';
import { SeloDoModo } from './BarraDoModo';

/** Quando a tarefa fecha: em que modo valeu, quantos pontos rendeu e o que pesou na conta. */
export default function ResumoDaTarefa({ resumo, modoAtual, foraDoRanking = false }: { resumo: Resumo | { modo: ModoDeJogo; pontos: number; com_ajuda: boolean }; modoAtual?: ModoDeJogo; foraDoRanking?: boolean }) {
    const completo = 'tentativas' in resumo ? resumo : null;
    return (
        <section className="resumo-tarefa" aria-label="Resumo da tarefa">
            <h3>Tarefa concluída</h3>
            <p>
                <SeloDoModo modo={resumo.modo} />
            </p>
            {resumo.com_ajuda ? (
                <p className="resumo-pontos" role="status">
                    <strong>0 pontos.</strong> Você abriu a solução comentada ou o Passeio desta tarefa, então ela conta como feita com ajuda e fica fora do ranking.
                </p>
            ) : (
                <p className="resumo-pontos" role="status">
                    <strong>{resumo.pontos} pontos</strong>
                    {completo && <span className="suave"> (multiplicador x{String(completo.multiplicador).replace('.', ',')}{completo.custo_dicas > 0 ? `, −${completo.custo_dicas} das pistas` : ''})</span>}
                </p>
            )}
            {foraDoRanking && !resumo.com_ajuda && <p className="suave">Esta fase é corrigida no navegador: os pontos entram no seu progresso, não no ranking.</p>}
            {completo && <p className="suave">{completo.tentativas === 1 ? '1 envio nesta tarefa.' : `${completo.tentativas} envios nesta tarefa.`}</p>}
            {modoAtual && modoAtual !== resumo.modo && <p className="suave">As próximas tarefas valem no modo que está escolhido agora.</p>}
        </section>
    );
}
