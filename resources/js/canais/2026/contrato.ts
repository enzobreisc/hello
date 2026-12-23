import { createElement } from 'react';
import type { ComponentType } from 'react';

import type { Canal as ContratoDoCanal, NotificacaoProps } from '../tipos';
import Canal2026 from './Canal2026';
import Aviso2026 from './Notificacao';

/** O aviso de 2026 tem props próprias: esta ponte o põe no contrato comum dos avisos. */
export const Notificacao: ComponentType<NotificacaoProps> = ({ mensagem, reduzirMovimento, onAbrir, onFechar }) =>
    createElement(Aviso2026, { mensagem, nomeDoJogador: '', reduzirMovimento, onAbrir, onDispensar: onFechar });

export const Canal: ContratoDoCanal = Canal2026;
