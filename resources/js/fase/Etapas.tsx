import type { EtapaDoJogo, TarefaDoJogo } from '../tipos';

interface Props {
    tarefa: TarefaDoJogo;
    indice: number;
    total: number;
    /** Quantas etapas, em ordem, já passaram. */
    concluidas: number;
    tarefaConcluida: boolean;
}

export function estadoDaEtapa(e: EtapaDoJogo, concluidas: number, tarefaConcluida: boolean): 'feita' | 'atual' | 'adiante' {
    if (tarefaConcluida || e.n <= concluidas) return 'feita';
    return e.n === concluidas + 1 ? 'atual' : 'adiante';
}

/** "Tarefa 2 de 5" (a quinta é o desafio de fase) e as três etapas, com o objetivo da que vem agora. */
export default function Etapas({ tarefa, indice, total, concluidas, tarefaConcluida }: Props) {
    const feitas = tarefaConcluida ? tarefa.etapas.length : Math.min(concluidas, tarefa.etapas.length);
    const atual = tarefa.etapas.find((e) => estadoDaEtapa(e, concluidas, tarefaConcluida) === 'atual');

    return (
        <section className="etapas" aria-label="Progresso da tarefa">
            <p className="etapas-titulo">
                <span>
                    Tarefa {indice + 1} de {total}
                </span>
                {tarefa.chefe && <span className="selo-chefe">desafio de fase</span>}
            </p>
            <ol className="etapas-lista" aria-label={`${feitas} de ${tarefa.etapas.length} etapas concluídas`}>
                {tarefa.etapas.map((e) => {
                    const estado = estadoDaEtapa(e, concluidas, tarefaConcluida);
                    return (
                        <li key={e.n} className={`etapa etapa-${estado}`} aria-current={estado === 'atual' ? 'step' : undefined}>
                            <span className="etapa-marca" aria-hidden="true">
                                {estado === 'feita' ? 'OK' : estado === 'atual' ? '>>' : '..'}
                            </span>
                            <span>
                                <span className="visualmente-oculto">Etapa {e.n}, {estado === 'feita' ? 'concluída' : estado === 'atual' ? 'em andamento' : 'adiante'}: </span>
                                {e.titulo}
                            </span>
                        </li>
                    );
                })}
            </ol>
            {atual && <p className="etapa-objetivo">{atual.objetivo}</p>}
        </section>
    );
}
