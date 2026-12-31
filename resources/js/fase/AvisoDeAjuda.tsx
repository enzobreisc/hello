/**
 * Aviso na tela de fase quando a tarefa já vale 0 ponto (abriu o Passeio ou a solução comentada). Diz o que é, o que
 * continua valendo e que dá para resolver mesmo assim, para praticar. Some quando a tarefa é concluída (o resumo assume).
 */
export default function AvisoDeAjuda({ comAjuda, concluida }: { comAjuda: boolean; concluida: boolean }) {
    if (!comAjuda || concluida) return null;
    return (
        <p className="aviso aviso-info aviso-ajuda" role="note">
            <strong>Esta tarefa vale 0 ponto e fica fora do ranking</strong>, porque você abriu o Passeio ou a solução comentada dela. Você pode resolver mesmo assim, para praticar. As outras tarefas continuam valendo pontos.
        </p>
    );
}
