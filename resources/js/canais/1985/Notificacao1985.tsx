import './canal1985.css';

import type { MensagemDeTarefa } from '../tipos';
import { chegadaDo, papelDa, remetente } from './modelo';
import { carimboDa } from './papeis';
import { resumo } from './texto';

export interface NotificacaoProps {
    mensagem: MensagemDeTarefa;
    reduzirMovimento: boolean;
    onAbrir(id: string): void;
    onFechar?(): void;
}

const CHAMADA = {
    memorando: { titulo: 'CHEGOU MEMORANDO', acao: 'Ler o memorando' },
    listagem: { titulo: 'SAIU LISTAGEM', acao: 'Ler a listagem' },
    bilhete: { titulo: 'BILHETE NA MESA', acao: 'Ler o bilhete' },
    telefone: { titulo: 'O TELEFONE TOCA', acao: 'Atender' },
} as const;

/** Aviso curto de mensagem nova: uma tira de formulário contínuo que desce da impressora. */
export default function Notificacao1985({ mensagem: m, reduzirMovimento, onAbrir, onFechar }: NotificacaoProps) {
    const papel = papelDa(m);
    const chamada = CHAMADA[papel];
    const r = remetente(m.de);
    const c = carimboDa(m);
    return (
        <div
            className={`c85-aviso c85-aviso-${papel}`}
            data-epoca="1985"
            data-chegada={chegadaDo(papel, reduzirMovimento)}
            role="status"
            aria-live="polite"
        >
            <span className="c85-aviso-furos" aria-hidden="true" />
            <div className="c85-aviso-miolo">
                <p className="c85-aviso-titulo">
                    {chamada.titulo}
                    {c && <span className={`c85-aviso-carimbo c85-carimbo-${c.classe}`}>{c.texto}</span>}
                </p>
                <p className="c85-aviso-de">
                    {r ? `${r.nome}, ${r.papel}` : m.de.nome} <span className="c85-aviso-hora">· {m.hora.split('·').pop()?.trim()}</span>
                </p>
                <p className="c85-aviso-resumo">{m.assunto ?? resumo(m.corpo, 70)}</p>
            </div>
            <div className="c85-aviso-acoes">
                <button type="button" className="c85-botao" onClick={() => onAbrir(m.id)}>
                    {chamada.acao}
                </button>
                {onFechar && (
                    <button type="button" className="c85-botao c85-botao-vazado" onClick={onFechar}>
                        Depois
                    </button>
                )}
            </div>
            <span className="c85-aviso-furos" aria-hidden="true" />
        </div>
    );
}
