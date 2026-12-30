import type { ReactNode } from "react";

/** As três ilustrações da pergunta "Você já programou?": código com balão e olho (Passeio), com lacuna e lâmpada (Fácil), com erro e besouro (Normal). Decorativas. */
function Editor({ children }: { children: ReactNode }) {
    return (
        <>
            <rect x="14" y="30" width="124" height="100" rx="9" fill="#101218" stroke="#F2F0E8" strokeWidth="4" />
            <rect x="26" y="44" width="50" height="8" rx="2" fill="#5CFF8F" />
            <rect x="36" y="61" width="70" height="8" rx="2" fill="#B9BCC8" />
            <rect x="36" y="78" width="40" height="8" rx="2" fill="#8AA6FF" />
            {children}
        </>
    );
}

export function IlustracaoPasseio() {
    return (
        <svg viewBox="0 0 200 160" aria-hidden="true" focusable="false">
            <Editor>
                <rect x="26" y="95" width="62" height="8" rx="2" fill="#B9BCC8" />
                <rect x="36" y="112" width="46" height="8" rx="2" fill="#FFD84A" />
                <rect x="20" y="78" width="112" height="14" fill="#5A4318" />
                <rect x="36" y="78" width="70" height="8" rx="2" fill="#B9BCC8" />
            </Editor>
            <path d="M104 14H186Q192 14 192 20V64Q192 70 186 70H132L118 86L120 70H110Q104 70 104 64V20Q104 14 110 14z" fill="#F2F0E8" stroke="#101218" strokeWidth="4" strokeLinejoin="round" />
            <rect x="114" y="26" width="62" height="7" rx="2" fill="#101218" />
            <rect x="114" y="40" width="44" height="7" rx="2" fill="#101218" />
            <rect x="114" y="54" width="54" height="7" rx="2" fill="#101218" />
            <ellipse cx="150" cy="122" rx="30" ry="19" fill="#F2F0E8" stroke="#101218" strokeWidth="4" />
            <circle cx="150" cy="122" r="10" fill="#101218" />
            <circle cx="154" cy="118" r="3.5" fill="#F2F0E8" />
        </svg>
    );
}

export function IlustracaoFacil() {
    return (
        <svg viewBox="0 0 200 160" aria-hidden="true" focusable="false">
            <Editor>
                <rect x="32" y="82" width="92" height="18" rx="4" fill="none" stroke="#FFB23E" strokeWidth="3.5" strokeDasharray="7 5" />
                <text x="40" y="96" fontFamily="IBM Plex Mono" fontWeight="600" fontSize="13" fill="#FFB23E">
                    TODO
                </text>
                <rect x="26" y="108" width="62" height="8" rx="2" fill="#B9BCC8" />
            </Editor>
            <g stroke="#F2F0E8" strokeWidth="4" strokeLinecap="round">
                <path d="M150 8V16M178 18L172 24M122 18L128 24M186 46H178M114 46H122" />
            </g>
            <circle cx="150" cy="46" r="22" fill="#FFB23E" stroke="#101218" strokeWidth="4" />
            <path d="M140 40Q144 33 152 33" fill="none" stroke="#F2F0E8" strokeWidth="4" strokeLinecap="round" />
            <rect x="138" y="68" width="24" height="14" rx="3" fill="#A8741F" stroke="#101218" strokeWidth="4" />
            <rect x="142" y="82" width="16" height="7" rx="3" fill="#101218" />
        </svg>
    );
}

export function IlustracaoNormal() {
    return (
        <svg viewBox="0 0 200 160" aria-hidden="true" focusable="false">
            <Editor>
                <rect x="26" y="95" width="62" height="8" rx="2" fill="#B9BCC8" />
                <path d="M36 100q7 -9 14 0t14 0t14 0t14 0" fill="none" stroke="#FF6B5B" strokeWidth="4" strokeLinecap="round" />
                <rect x="36" y="108" width="56" height="8" rx="2" fill="#B9BCC8" />
            </Editor>
            <g transform="translate(150 50) rotate(14)">
                <path d="M-30 -22H14L34 0L14 22H-30z" fill="#F2F0E8" stroke="#101218" strokeWidth="4" strokeLinejoin="round" />
                <circle cx="14" cy="0" r="5" fill="#101218" />
                <circle cx="-12" cy="0" r="12" fill="#FFB23E" stroke="#101218" strokeWidth="3.5" />
                <rect x="-18" y="-2.5" width="12" height="5" fill="#101218" />
            </g>
            <g stroke="#101218" strokeWidth="3.5" strokeLinecap="round">
                <path d="M142 112L132 104M144 124H130M142 136L132 144M170 112L180 104M168 124H182M170 136L180 144" />
            </g>
            <ellipse cx="156" cy="124" rx="13" ry="17" fill="#F2F0E8" stroke="#101218" strokeWidth="4" />
            <circle cx="156" cy="104" r="8" fill="#F2F0E8" stroke="#101218" strokeWidth="4" />
            <path d="M156 108V140" stroke="#101218" strokeWidth="3" />
        </svg>
    );
}
