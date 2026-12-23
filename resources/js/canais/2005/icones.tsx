/**
 * Ícones de 2005, desenhados do zero em grade de 16 px (como os de sistema da época): contorno escuro de 1 px,
 * cor chapada e um brilho no alto. Nenhum vem de biblioteca nem copia ícone de programa real.
 * Todos são decorativos (aria-hidden): o texto ao lado diz o que são.
 */
import type { ReactNode } from 'react';

import type { Anexo } from '../tipos';
import type { Status } from './conversa';

type P = { tamanho?: number; className?: string };

const base = (t = 16) => ({
    width: t,
    height: t,
    viewBox: '0 0 16 16',
    'aria-hidden': true as const,
    focusable: 'false' as const,
    shapeRendering: 'crispEdges' as const,
});

const CONTORNO = '#16202B';

/** Envelope fechado (não lido) ou aberto (lido). */
export function IconeEnvelope({ aberto = false, tamanho, className }: P & { aberto?: boolean }) {
    return (
        <svg {...base(tamanho)} className={className}>
            {aberto ? (
                <>
                    <path d="M1.5 7.5 8 2.5l6.5 5v6h-13z" fill="#F1EFE8" stroke={CONTORNO} />
                    <path d="M3.5 5.5h9v4l-4.5 2.5-4.5-2.5z" fill="#FFFFFF" stroke="#A9AEB7" />
                    <path d="M1.5 13.5 6.5 9.5M14.5 13.5l-5-4" stroke={CONTORNO} />
                </>
            ) : (
                <>
                    <rect x="1.5" y="3.5" width="13" height="9" fill="#FFF6D6" stroke={CONTORNO} />
                    <path d="M1.5 3.5 8 9l6.5-5.5" fill="none" stroke={CONTORNO} />
                    <rect x="11" y="5" width="2" height="2" fill="#FF8A4C" />
                </>
            )}
        </svg>
    );
}

/** Clipe de papel: a mensagem tem anexo. */
export function IconeClipe({ tamanho, className }: P) {
    return (
        <svg {...base(tamanho)} className={className} shapeRendering="geometricPrecision">
            <path
                d="M10.5 4v7a2.5 2.5 0 0 1-5 0V3.5a1.6 1.6 0 0 1 3.2 0V10.5a.7.7 0 0 1-1.4 0V5"
                fill="none"
                stroke="#4A4E57"
                strokeWidth="1.3"
                strokeLinecap="round"
            />
        </svg>
    );
}

/** Bandeira vermelha de prioridade alta. */
export function IconeBandeira({ tamanho, className }: P) {
    return (
        <svg {...base(tamanho)} className={className}>
            <rect x="3" y="1.5" width="1.5" height="13.5" fill={CONTORNO} />
            <path d="M4.5 2.5h8l-2 3 2 3h-8z" fill="#C8382E" stroke="#8C1D1D" />
            <rect x="5" y="3" width="5" height="1" fill="#FF8A7A" />
        </svg>
    );
}

/** Seta azul para baixo: prioridade baixa. */
export function IconeBaixa({ tamanho, className }: P) {
    return (
        <svg {...base(tamanho)} className={className}>
            <path d="M6 2.5h4v6h3l-5 5.5L3 8.5h3z" fill="#2D6CA2" stroke="#1F4B73" />
        </svg>
    );
}

/** Folha de papel com a dobra, base dos ícones de anexo. */
function Folha({ children }: { children?: ReactNode }) {
    return (
        <>
            <path d="M3.5 1.5h6l3 3v10h-9z" fill="#FFFFFF" stroke={CONTORNO} />
            <path d="M9.5 1.5v3h3" fill="#D9E4EE" stroke={CONTORNO} />
            {children}
        </>
    );
}

export function IconeAnexo({ tipo, tamanho, className }: P & { tipo: Anexo['tipo'] }) {
    return (
        <svg {...base(tamanho)} className={className}>
            {tipo === 'codigo' && (
                <Folha>
                    <path d="M7 7 5.5 9 7 11M9 7l1.5 2L9 11" fill="none" stroke="#1F4FA8" />
                </Folha>
            )}
            {tipo === 'log' && (
                <Folha>
                    <rect x="5" y="6" width="5" height="1" fill="#4A4E57" />
                    <rect x="5" y="8" width="6" height="1" fill="#4A4E57" />
                    <rect x="5" y="10" width="4" height="1" fill="#8C1D1D" />
                    <rect x="5" y="12" width="6" height="1" fill="#4A4E57" />
                </Folha>
            )}
            {tipo === 'tabela' && (
                <>
                    <rect x="1.5" y="2.5" width="13" height="11" fill="#FFFFFF" stroke={CONTORNO} />
                    <rect x="2" y="3" width="12" height="3" fill="#1E5C3A" />
                    <path d="M1.5 9.5h13M6.5 6v7.5M10.5 6v7.5" stroke="#A9AEB7" />
                </>
            )}
            {tipo === 'imagem' && (
                <>
                    <rect x="1.5" y="2.5" width="13" height="11" fill="#9FD8FF" stroke={CONTORNO} />
                    <path d="M2 13l4-5 3 3 2-2 3 4z" fill="#3E7D4A" />
                    <rect x="10" y="4" width="2" height="2" fill="#FFB23E" />
                </>
            )}
            {tipo === 'arquivo' && (
                <Folha>
                    <rect x="5" y="9" width="6" height="3" fill="#8C1D1D" />
                </Folha>
            )}
        </svg>
    );
}

/**
 * Status no mensageiro: a forma muda junto com a cor (disponível tem o visto, ocupado tem a barra,
 * ausente tem o relógio, desconectado é vazado), e o texto vai sempre ao lado.
 */
export function IconeStatus({ status, tamanho, className }: P & { status: Status }) {
    return (
        <svg {...base(tamanho)} className={className} shapeRendering="geometricPrecision">
            {status === 'disponivel' && (
                <>
                    <circle cx="8" cy="8" r="6.5" fill="#2E8B57" stroke="#1E5C3A" />
                    <path d="M5 8.2 7.2 10.4 11 6" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
                </>
            )}
            {status === 'ocupado' && (
                <>
                    <circle cx="8" cy="8" r="6.5" fill="#C8382E" stroke="#8C1D1D" />
                    <rect x="4.5" y="7" width="7" height="2" fill="#FFFFFF" />
                </>
            )}
            {status === 'ausente' && (
                <>
                    <circle cx="8" cy="8" r="6.5" fill="#FF9A5C" stroke="#8A4B00" />
                    <path d="M8 4.5V8h2.5" fill="none" stroke="#16202B" strokeWidth="1.4" />
                </>
            )}
            {status === 'offline' && <circle cx="8" cy="8" r="6" fill="#FFFFFF" stroke="#6B6F78" strokeWidth="1.5" />}
        </svg>
    );
}

/** Ícone do cliente de e-mail inventado (Pombal): envelope com selo e asa. */
export function IconePombal({ tamanho, className }: P) {
    return (
        <svg {...base(tamanho)} className={className}>
            <rect x="1.5" y="4.5" width="11" height="8" fill="#FFF6D6" stroke={CONTORNO} />
            <path d="M1.5 4.5 7 9l5.5-4.5" fill="none" stroke={CONTORNO} />
            <path d="M10 1.5h5l-2 2h-1.5l-1.5 2z" fill="#FF9A5C" stroke="#8A4B00" />
        </svg>
    );
}

/** Ícone do mensageiro inventado (Papo): dois balões de conversa, um laranja e um azul. */
export function IconePapo({ tamanho, className }: P) {
    return (
        <svg {...base(tamanho)} className={className}>
            <path d="M1.5 2.5h9v6h-5l-3 2.5v-2.5h-1z" fill="#FF9A5C" stroke="#8A4B00" />
            <path d="M6.5 7.5h8v5.5h-1v2l-2.5-2h-4.5z" fill="#6AA8FF" stroke="#1F4B73" />
        </svg>
    );
}

/** Celular de abrir, visto de frente, para a bandeja e o aviso de torpedo. */
export function IconeCelular({ tamanho, className }: P) {
    return (
        <svg {...base(tamanho)} className={className}>
            <rect x="4.5" y="1.5" width="7" height="13" fill="#4A4E57" stroke={CONTORNO} />
            <rect x="5.5" y="3" width="5" height="4" fill="#9FD8FF" />
            <path d="M6 9h1M9 9h1M6 11h1M9 11h1M6 13h1M9 13h1" stroke="#D7DAE0" />
        </svg>
    );
}

/** Pasta amarela da árvore de pastas. */
export function IconePasta({ tamanho, className }: P) {
    return (
        <svg {...base(tamanho)} className={className}>
            <path d="M1.5 3.5h5l1 1.5h7v8.5h-13z" fill="#FFE08A" stroke="#8A4B00" />
            <rect x="2" y="6" width="12" height="1" fill="#FFF6D6" />
        </svg>
    );
}

/** Caixa de entrada: bandeja com seta. */
export function IconeEntrada({ tamanho, className }: P) {
    return (
        <svg {...base(tamanho)} className={className}>
            <path d="M1.5 9.5 3.5 5.5h9l2 4v4h-13z" fill="#D9E4EE" stroke={CONTORNO} />
            <path d="M1.5 9.5h4l1 1.5h3l1-1.5h4" fill="none" stroke={CONTORNO} />
            <path d="M7 1.5h2v3h2L8 8 5 4.5h2z" fill="#2D6CA2" />
        </svg>
    );
}

/** Enviados: envelope com seta para fora. */
export function IconeEnviados({ tamanho, className }: P) {
    return (
        <svg {...base(tamanho)} className={className}>
            <rect x="1.5" y="5.5" width="10" height="8" fill="#FFFFFF" stroke={CONTORNO} />
            <path d="M1.5 5.5 6.5 10l5-4.5" fill="none" stroke={CONTORNO} />
            <path d="M9 1.5h3V0l3.5 3L12 6V4.5H9z" fill="#1E5C3A" />
        </svg>
    );
}
