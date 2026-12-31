import type { TipoDeObjeto } from '../tipos';

/** Ícones-forma da lista "Aqui perto": desenhados, chapados, sem emoji. Um por tipo de ponto, o mesmo em todas as épocas. */
export default function Icone({ tipo }: { tipo: TipoDeObjeto }) {
    const f = { className: 'esc-icone', viewBox: '0 0 26 26', 'aria-hidden': true, focusable: false } as const;
    switch (tipo) {
        case 'editor':
            return (
                <svg {...f}>
                    <rect x="3" y="3" width="20" height="14" rx="2" fill="currentColor" />
                    <rect x="6" y="6" width="14" height="8" rx="1" fill="#101218" />
                    <rect x="8" y="19" width="10" height="4" rx="1" fill="currentColor" />
                </svg>
            );
        case 'canal':
            return (
                <svg {...f}>
                    <path d="M3 9a10 6 0 0 1 20 0v3h-5v-2h-10v2h-5z" fill="currentColor" />
                    <rect x="8" y="14" width="10" height="9" rx="2" fill="currentColor" />
                </svg>
            );
        case 'npc':
            return (
                <svg {...f}>
                    <circle cx="13" cy="8" r="5" fill="currentColor" />
                    <path d="M3 24c0-6 4-9 10-9s10 3 10 9z" fill="currentColor" />
                </svg>
            );
        case 'guia':
            return (
                <svg {...f}>
                    <rect x="3" y="4" width="8" height="18" rx="1" fill="currentColor" />
                    <rect x="12" y="3" width="5" height="19" rx="1" fill="currentColor" />
                    <path d="M18 7l5 1.5-4 13.5-4-1z" fill="currentColor" />
                </svg>
            );
        case 'saida':
            return (
                <svg {...f}>
                    <rect x="8" y="2" width="10" height="8" fill="currentColor" />
                    <rect x="3" y="10" width="20" height="9" rx="2" fill="currentColor" />
                    <rect x="7" y="16" width="12" height="8" fill="#101218" stroke="currentColor" strokeWidth="2" />
                </svg>
            );
        case 'calendario':
            return (
                <svg {...f}>
                    <rect x="3" y="4" width="20" height="19" rx="2" fill="currentColor" />
                    <rect x="3" y="4" width="20" height="5" fill="#D9533B" />
                    <rect x="7" y="12" width="4" height="4" fill="#101218" />
                    <rect x="14" y="12" width="4" height="4" fill="#101218" />
                    <rect x="7" y="18" width="4" height="3" fill="#101218" />
                </svg>
            );
        case 'lembranca':
            return (
                <svg {...f}>
                    <path d="M5 3h13l3 3v17H5z" fill="currentColor" />
                    <path d="M8 10h10M8 14h10M8 18h6" stroke="#101218" strokeWidth="2" />
                </svg>
            );
        case 'segredo':
            return (
                <svg {...f}>
                    <path d="M13 2C9 9 6 12 6 16a7 7 0 0 0 14 0c0-4-3-7-7-14z" fill="currentColor" />
                </svg>
            );
        case 'passeio':
            return (
                <svg {...f}>
                    <circle cx="13" cy="13" r="10" fill="currentColor" />
                    <path d="M10 8l8 5-8 5z" fill="#101218" />
                </svg>
            );
        case 'pordentro':
            return (
                <svg {...f}>
                    <rect x="3" y="3" width="20" height="20" rx="2" fill="currentColor" />
                    <rect x="6" y="9" width="6" height="5" fill="#101218" />
                    <rect x="14" y="9" width="6" height="5" fill="#101218" />
                    <rect x="6" y="16" width="6" height="5" fill="#101218" />
                    <rect x="14" y="16" width="6" height="5" fill="#101218" />
                </svg>
            );
        case 'porta':
            return (
                <svg {...f}>
                    <rect x="5" y="2" width="16" height="22" rx="1" fill="currentColor" />
                    <circle cx="17" cy="14" r="1.6" fill="#101218" />
                </svg>
            );
    }
}
