import './canalGeral.css';

import type { NotificacaoProps } from '../tipos';
import { resumo } from '../1985/texto';

/** Aviso de mensagem nova para a época que ainda não tem o desenho próprio: cartão pequeno com o remetente e o começo do texto. */
export default function NotificacaoGeral({ mensagem: m, reduzirMovimento, onAbrir, onFechar }: NotificacaoProps) {
    const de = 'papel' in m.de ? m.de : null;

    return (
        <div className="cg-aviso" data-chegada={reduzirMovimento ? 'fade' : 'sobe'} role="status" aria-live="polite">
            <span className="cg-aviso-ponto" style={{ background: de?.cor }} aria-hidden="true" />
            <div className="cg-aviso-texto">
                <strong>{de?.nome ?? 'Você'}</strong>
                <span>{m.assunto ?? resumo(m.corpo, 70)}</span>
            </div>
            <button type="button" className="cg-botao" onClick={() => onAbrir(m.id)}>
                Ler
            </button>
            {onFechar && (
                <button type="button" className="cg-fechar" onClick={onFechar} aria-label="Dispensar o aviso">
                    ×
                </button>
            )}
        </div>
    );
}
