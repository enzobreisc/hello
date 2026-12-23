import './canal2015.css';

import type { NotificacaoProps } from '../tipos';
import { canalDoChat, chegadaDa, horaCurta, remetente, superficieDa } from './modelo';
import { IconeDaAba } from './objetos';
import { resumo } from './texto';

export type { NotificacaoProps };

/**
 * Aviso curto de mensagem nova: a notificação do navegador que desliza no canto da tela. No celular, o aviso é o
 * da tela de bloqueio, que treme junto com o aparelho.
 */
export default function Notificacao2015({ mensagem: m, reduzirMovimento, onAbrir, onFechar }: NotificacaoProps) {
    const sup = superficieDa(m);
    const r = remetente(m.de);
    const nome = r?.nome ?? m.de.nome;
    const urgente = m.urgencia === 'alta' || m.tipo === 'urgencia';
    const titulo = {
        chat: `${nome} em #${canalDoChat([m]).nome}`,
        email: `E-mail de ${nome}`,
        quadro: `${nome} mexeu num cartão do quadro`,
        celular: `${nome}, no celular`,
    }[sup];
    const acao = { chat: 'Ver no chat', email: 'Ler o e-mail', quadro: 'Abrir o cartão', celular: 'Ver no celular' }[sup];
    return (
        <div className={`c15-aviso c15-aviso-${sup}`} data-epoca="2015" data-chegada={chegadaDa(sup, reduzirMovimento)} role="status" aria-live="polite">
            {sup === 'celular' ? (
                <span className="c15-aviso-celular" aria-hidden="true">
                    <i />
                </span>
            ) : (
                <IconeDaAba tipo={sup} />
            )}
            <div className="c15-aviso-miolo">
                <p className="c15-aviso-titulo">
                    {titulo}
                    {urgente && <span className="c15-marca c15-marca-urgente">urgente</span>}
                </p>
                <p className="c15-aviso-texto">{m.assunto ?? resumo(m.corpo, 80)}</p>
                <p className="c15-aviso-hora">
                    {r?.papel ? `${r.papel} · ` : ''}
                    {horaCurta(m.hora)}
                </p>
            </div>
            <div className="c15-aviso-acoes">
                <button type="button" className="c15-botao" onClick={() => onAbrir(m.id)}>
                    {acao}
                </button>
                {onFechar && (
                    <button type="button" className="c15-botao c15-botao-vazado" onClick={onFechar}>
                        Depois
                    </button>
                )}
            </div>
        </div>
    );
}
