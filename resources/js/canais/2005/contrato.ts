import { createElement } from 'react';
import type { ComponentType } from 'react';

import { resumo } from '../1985/texto';
import type { Canal as ContratoDoCanal, NotificacaoProps } from '../tipos';
import Canal2005 from './Canal2005';
import { programaDe } from './conversa';
import { Notificacao as Balao2005 } from './Notificacao';
import { semCabecalhoDoPapo } from './texto';

/**
 * O balão de 2005 tem props próprias: esta ponte o põe no contrato comum dos avisos. Na página do código não há
 * bandeja: o balão entra no canto (c5-aviso-pagina), sem o bico que aponta o relógio.
 */
export const Notificacao: ComponentType<NotificacaoProps> = ({ mensagem: m, reduzirMovimento, onAbrir, onFechar }) =>
    createElement(
        'div',
        { className: 'c5-aviso-pagina' },
        createElement(Balao2005, {
            programa: programaDe(m),
            titulo: `Nova mensagem de ${m.de.nome}`,
            texto: m.assunto ?? resumo(semCabecalhoDoPapo(m.corpo), 80),
            reduzirMovimento,
            // Na página, quem decide quando o aviso sai é a própria página (AvisoDaMesa), que pausa com mouse e foco.
            duracao: 0,
            onAbrir: () => onAbrir(m.id),
            onFechar: () => onFechar?.(),
        }),
    );

export const Canal: ContratoDoCanal = Canal2005;
