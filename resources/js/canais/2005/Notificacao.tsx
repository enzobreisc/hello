/**
 * Balão da bandeja de 2005: sobe do relógio quando chega e-mail, mensagem ou torpedo. Clicar no corpo abre a
 * mensagem; o "x" só fecha. Some sozinho depois de alguns segundos. Com movimento reduzido só aparece e some
 * com fade, sem subir.
 */
import { useEffect, useRef } from 'react';

import { IconeCelular, IconePapo, IconePombal } from './icones';
import type { Programa } from './conversa';

export interface NotificacaoProps {
    programa: Programa;
    /** "Nova mensagem de Dona Marlene" */
    titulo: string;
    /** Assunto ou começo do texto. */
    texto: string;
    reduzirMovimento: boolean;
    /** Milissegundos até sumir sozinho; 0 deixa o balão até o jogador agir. */
    duracao?: number;
    onAbrir(): void;
    onFechar(): void;
}

const NOME_DO_PROGRAMA: Record<Programa, string> = {
    correio: 'Pombal',
    papo: 'Papo',
    celular: 'Celular',
};

export function Notificacao({ programa, titulo, texto, reduzirMovimento, duracao = 9000, onAbrir, onFechar }: NotificacaoProps) {
    // O tempo conta da chegada: um onFechar novo a cada render do pai não pode reiniciar a contagem.
    const fecharRef = useRef(onFechar);
    fecharRef.current = onFechar;
    useEffect(() => {
        if (!duracao) {
            return;
        }
        const t = window.setTimeout(() => fecharRef.current(), duracao);
        return () => window.clearTimeout(t);
    }, [duracao]);

    const Icone = programa === 'correio' ? IconePombal : programa === 'papo' ? IconePapo : IconeCelular;

    return (
        <div
            className={`c5-balao ${reduzirMovimento ? 'c5-balao--fade' : 'c5-balao--sobe'}`}
            role="status"
            aria-live="polite"
            data-programa={programa}
        >
            <button type="button" className="c5-balao__abrir" onClick={onAbrir}>
                <span className="c5-balao__cabeca">
                    <Icone tamanho={16} />
                    <span className="c5-balao__programa">{NOME_DO_PROGRAMA[programa]}</span>
                </span>
                <strong className="c5-balao__titulo">{titulo}</strong>
                <span className="c5-balao__texto">{texto}</span>
                <span className="c5-balao__dica">Clique para abrir</span>
            </button>
            <button type="button" className="c5-balao__fechar" onClick={onFechar} aria-label="Fechar o aviso">
                <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                    <path d="M1 1l8 8M9 1 1 9" stroke="currentColor" strokeWidth="2" />
                </svg>
            </button>
        </div>
    );
}
