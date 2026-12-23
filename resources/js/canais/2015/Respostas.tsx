import type { MensagemDeTarefa } from '../tipos';
import { textoPlano } from './texto';

/**
 * As respostas prontas do jogador, como as sugestões de resposta rápida da época. Mudam só o tom da conversa.
 * Depois de respondida, mostra o que foi enviado no lugar dos botões.
 */
export default function Respostas({
    mensagem,
    respostaId,
    rotulo,
    onResponder,
}: {
    mensagem: MensagemDeTarefa;
    respostaId: string | null;
    rotulo: string;
    onResponder(respostaId: string): void;
}) {
    const respostas = mensagem.respostas ?? [];
    if (!respostas.length) return null;
    const enviada = respostaId ? respostas.find((r) => r.id === respostaId) : undefined;
    return (
        <section className="c15-respostas" aria-label="Respostas rápidas">
            {enviada ? (
                <p className="c15-respondido">
                    <span className="c15-respondido-marca" aria-hidden="true">
                        ✓
                    </span>
                    Você respondeu: “{textoPlano(enviada.texto)}”
                </p>
            ) : (
                <>
                    <h3>
                        {rotulo} <span>muda só o tom</span>
                    </h3>
                    <ul>
                        {respostas.map((r) => (
                            <li key={r.id}>
                                <button type="button" className="c15-resposta" onClick={() => onResponder(r.id)}>
                                    {r.texto}
                                </button>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </section>
    );
}
