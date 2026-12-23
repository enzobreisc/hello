import './canal1989.css';

import { resumo } from '../1985/texto';
import type { MensagemDeTarefa } from '../tipos';
import { type Papel, chegadaDo, comNome, horaCurta, papelDa, remetente } from './modelo';
import { carimboDa } from './papeis';

export interface NotificacaoProps {
    mensagem: MensagemDeTarefa;
    reduzirMovimento: boolean;
    /** Nome do jogador, para trocar `{nome}` no resumo. */
    nomeDoJogador?: string;
    onAbrir(id: string): void;
    onFechar?(): void;
}

const CHAMADA: Record<Papel, { titulo: string; acao: string }> = {
    memorando: { titulo: 'COMUNICAÇÃO INTERNA', acao: 'Ler a comunicação' },
    fax: { titulo: 'CHEGOU FAX', acao: 'Pegar o fax' },
    bbs: { titulo: 'CORREIO NA BBS', acao: 'Ler o correio' },
    telefone: { titulo: 'O TELEFONE TOCA', acao: 'Atender' },
    bilhete: { titulo: 'BILHETE NA MESA', acao: 'Ler o bilhete' },
    listagem: { titulo: 'SAIU LISTAGEM', acao: 'Ler a listagem' },
};

/** Aviso curto de mensagem nova: uma tira com a faixa do aparelho que recebeu. */
export default function Notificacao1989({ mensagem: m, reduzirMovimento, nomeDoJogador = 'Você', onAbrir, onFechar }: NotificacaoProps) {
    const papel = papelDa(m);
    const chamada = CHAMADA[papel];
    const r = remetente(m.de);
    const c = carimboDa(m);
    return (
        <div className={`c89-aviso c89-aviso-${papel}`} data-epoca="1989" data-chegada={chegadaDo(papel, reduzirMovimento)} role="status" aria-live="polite">
            <p className="c89-aviso-titulo">
                <span>{chamada.titulo}</span>
                {c && <span className={`c89-aviso-carimbo c89-aviso-carimbo-${c.classe}`}>{c.texto}</span>}
            </p>
            <div className="c89-aviso-miolo">
                <p className="c89-aviso-de">
                    {r ? `${r.nome}, ${r.papel}` : m.de.nome} <span className="c89-aviso-hora">· {horaCurta(m.hora)}</span>
                </p>
                <p className="c89-aviso-resumo">{comNome(m.assunto ?? resumo(m.corpo, 70), nomeDoJogador)}</p>
            </div>
            <div className="c89-aviso-acoes">
                <button type="button" className="c89-botao" onClick={() => onAbrir(m.id)}>
                    {chamada.acao}
                </button>
                {onFechar && (
                    <button type="button" className="c89-botao c89-botao-vazado" onClick={onFechar}>
                        Depois
                    </button>
                )}
            </div>
        </div>
    );
}
