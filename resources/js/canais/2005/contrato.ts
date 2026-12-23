import { createElement } from 'react';
import type { ComponentType } from 'react';

import { resumo } from '../1985/texto';
import type { Canal as ContratoDoCanal, NotificacaoProps } from '../tipos';
import Canal2005 from './Canal2005';
import { programaDe } from './conversa';
import { Notificacao as Balao2005 } from './Notificacao';

/** O balão de 2005 tem props próprias: esta ponte o põe no contrato comum dos avisos. */
export const Notificacao: ComponentType<NotificacaoProps> = ({ mensagem: m, reduzirMovimento, onAbrir, onFechar }) =>
    createElement(Balao2005, {
        programa: programaDe(m),
        titulo: `Nova mensagem de ${m.de.nome}`,
        texto: m.assunto ?? resumo(m.corpo, 80),
        reduzirMovimento,
        onAbrir: () => onAbrir(m.id),
        onFechar: () => onFechar?.(),
    });

export const Canal: ContratoDoCanal = Canal2005;
