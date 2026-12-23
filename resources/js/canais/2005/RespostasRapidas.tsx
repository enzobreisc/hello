/**
 * Respostas rápidas do jogador: botões com o texto pronto. Mudam só o tom da conversa, nunca o resultado.
 * Depois de escolher, os botões dão lugar à resposta enviada.
 */
import type { MensagemDeTarefa } from '../tipos';
import { IconeEnviados } from './icones';

interface Props {
    m: MensagemDeTarefa;
    respondida?: string;
    podeResponder: boolean;
    mensagens: MensagemDeTarefa[];
    rotulo: string;
    onResponder(mensagemId: string, respostaId: string): void;
    /** No mensageiro a resposta enviada já aparece na conversa; aqui só some o grupo de botões. */
    esconderEnviada?: boolean;
}

export function RespostasRapidas({ m, respondida, podeResponder, rotulo, onResponder, esconderEnviada }: Props) {
    const respostas = m.respostas ?? [];
    if (!podeResponder || respostas.length === 0) {
        return null;
    }
    if (respondida) {
        if (esconderEnviada) {
            return null;
        }
        const r = respostas.find((x) => x.id === respondida);
        return (
            <p className="c5-respondida">
                <IconeEnviados /> Você respondeu: <q>{r?.texto}</q>
            </p>
        );
    }
    return (
        <div className="c5-respostas" role="group" aria-label={rotulo}>
            <span className="c5-respostas__rotulo">{rotulo}:</span>
            <div className="c5-respostas__botoes">
                {respostas.map((r) => (
                    <button key={r.id} type="button" className="c5-botao c5-botao--resposta" onClick={() => onResponder(m.id, r.id)}>
                        {r.texto}
                    </button>
                ))}
            </div>
        </div>
    );
}
