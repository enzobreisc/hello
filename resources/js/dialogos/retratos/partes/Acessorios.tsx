/**
 * Acessórios, pelos do rosto e nariz. Os de rosto vêm depois do cabelo; os de
 * corpo, depois da roupa.
 */
import type { ReactNode } from 'react';

import { CONTORNO, PAPEL, TINTA } from '../cores';
import type { Acessorio, Aparencia } from '../personagens';

const OURO = '#E3B341';
const C = { stroke: CONTORNO, strokeWidth: 1.2, strokeLinejoin: 'round' as const };

const DE_CORPO: Acessorio[] = ['corrente', 'choker', 'fone_walkman', 'cracha_pendrive', 'caneta_bolso'];

function Um({ a }: { a: Acessorio }): ReactNode {
    switch (a) {
        case 'oculos_grandes':
            return (
                <g fill="#FFFFFF" fillOpacity="0.18" stroke="#8A6A4A" strokeWidth="1.6">
                    <rect x="41" y="44" width="17" height="16" rx="5" />
                    <rect x="62" y="44" width="17" height="16" rx="5" />
                    <path d="M58 50Q60 48 62 50M41 49L36 51M79 49L84 51" fill="none" />
                </g>
            );
        case 'oculos_aro_grosso':
            return (
                <g fill="none" stroke="#2A1D17" strokeWidth="2.8">
                    <rect x="42.5" y="47" width="15" height="10.5" rx="2" />
                    <rect x="62.5" y="47" width="15" height="10.5" rx="2" />
                    <path d="M57.5 50H62.5M42.5 50L36 49M77.5 50L84 49" strokeWidth="2" />
                </g>
            );
        case 'oculos_redondos':
            return (
                <g fill="none" stroke="#4A4E57" strokeWidth="1.6">
                    <circle cx="50" cy="52" r="7" />
                    <circle cx="70" cy="52" r="7" />
                    <path d="M57 51Q60 49 63 51M43 51L36 50M77 51L84 50" />
                </g>
            );
        case 'oculos_hipster':
            return (
                <g fill="none" stroke={TINTA} strokeWidth="3.2">
                    <path d="M42 46H58V54Q58 59 53 59H47Q42 59 42 54Z" />
                    <path d="M62 46H78V54Q78 59 73 59H67Q62 59 62 54Z" />
                    <path d="M58 48H62M42 48L36 49M78 48L84 49" strokeWidth="2.4" />
                </g>
            );
        case 'oculos_leitura':
            return (
                <g>
                    <path d="M36 56Q30 80 42 92M84 56Q90 80 78 92" fill="none" stroke={OURO} strokeWidth="1" />
                    <g fill="#FFFFFF" fillOpacity="0.2" stroke="#7A2E5D" strokeWidth="1.8">
                        <path d="M43 56H57Q57 62 50 62Q43 62 43 56Z" />
                        <path d="M63 56H77Q77 62 70 62Q63 62 63 56Z" />
                        <path d="M57 56.5Q60 55 63 56.5M43 56L36 55M77 56L84 55" fill="none" strokeWidth="1.4" />
                    </g>
                </g>
            );
        case 'lapis_orelha':
            return (
                <g>
                    <path d="M83 38L97 48" stroke={CONTORNO} strokeWidth="5" strokeLinecap="round" />
                    <path d="M83 38L97 48" stroke="#F2C94C" strokeWidth="2.8" strokeLinecap="round" />
                    <path d="M95.4 46.8L97 48" stroke="#3B2A1E" strokeWidth="2.8" strokeLinecap="round" />
                </g>
            );
        case 'corrente':
            return <path d="M51 92Q60 104 69 92" fill="none" stroke={OURO} strokeWidth="1.6" strokeDasharray="2 1" />;
        case 'fone_walkman':
            return (
                <g>
                    <path d="M40 86Q60 100 80 86" fill="none" stroke="#9AA0B0" strokeWidth="2.2" />
                    <circle cx="40" cy="86" r="6.4" fill="#FF8A3C" {...C} />
                    <circle cx="80" cy="86" r="6.4" fill="#FF8A3C" {...C} />
                </g>
            );
        case 'brinco_argola':
            return (
                <g fill="none" stroke={OURO} strokeWidth="1.8">
                    <circle cx="35" cy="65" r="4.6" />
                    <circle cx="85" cy="65" r="4.6" />
                </g>
            );
        case 'headset_mic':
            return (
                <g>
                    <path d="M34 52Q33 17 60 17Q87 17 86 52" fill="none" stroke={CONTORNO} strokeWidth="5" />
                    <path d="M34 52Q33 17 60 17Q87 17 86 52" fill="none" stroke="#3B3F4E" strokeWidth="2.8" />
                    <rect x="29" y="46" width="9" height="15" rx="3.5" fill="#2A2D39" {...C} />
                    <rect x="82" y="46" width="9" height="15" rx="3.5" fill="#2A2D39" {...C} />
                    <path d="M35 60Q38 72 50 71" fill="none" stroke="#2A2D39" strokeWidth="2.2" strokeLinecap="round" />
                    <circle cx="51" cy="71" r="2.8" fill="#3B3F4E" {...C} />
                </g>
            );
        case 'presilha_borboleta':
            return (
                <g transform="translate(44 33) rotate(-20)" {...C} strokeWidth="1">
                    <path d="M0 0L-6 -5Q-8 0 -6 4Z" fill="#9BD0FF" />
                    <path d="M0 0L6 -5Q8 0 6 4Z" fill="#FF9AD5" />
                    <circle r="1.3" fill={PAPEL} />
                </g>
            );
        case 'choker':
            return <path d="M51 80Q60 84 69 80" fill="none" stroke={TINTA} strokeWidth="2.6" />;
        case 'cracha_pendrive':
            return (
                <g>
                    <path d="M52 90L58 112M68 90L62 112" stroke="#2D6CA2" strokeWidth="2" />
                    <rect x="56" y="111" width="8" height="9" rx="1.4" fill="#3B3F4E" {...C} />
                    <rect x="57.5" y="119" width="5" height="3" fill="#C9C6BC" />
                </g>
            );
        case 'fone_sem_fio':
            return (
                <g fill={PAPEL} {...C} strokeWidth="1">
                    <circle cx="85" cy="55" r="2.6" />
                    <rect x="84" y="56" width="2.8" height="7" rx="1.4" />
                </g>
            );
        case 'brinco_geometrico':
            return (
                <g fill={OURO} {...C} strokeWidth="1">
                    <path d="M35 61L31 70H39Z" />
                    <path d="M85 61L81 70H89Z" />
                </g>
            );
        case 'caneta_bolso':
            return (
                <g>
                    <path d="M82 104V96" stroke={CONTORNO} strokeWidth="3.4" strokeLinecap="round" />
                    <path d="M82 104V96" stroke="#2F4A7D" strokeWidth="1.8" strokeLinecap="round" />
                </g>
            );
        case 'presilhas_coloridas':
            return (
                <g {...C} strokeWidth="1">
                    <rect x="38" y="30" width="7" height="3.4" rx="1.6" fill="#FF8A7A" transform="rotate(-30 41 31)" />
                    <rect x="75" y="30" width="7" height="3.4" rx="1.6" fill="#6AA8FF" transform="rotate(30 79 31)" />
                </g>
            );
    }
}

export function AcessoriosRosto({ ap }: { ap: Aparencia }) {
    return (
        <g>
            {ap.acessorios
                .filter((a) => !DE_CORPO.includes(a))
                .map((a) => (
                    <Um key={a} a={a} />
                ))}
        </g>
    );
}

export function AcessoriosCorpo({ ap }: { ap: Aparencia }) {
    return (
        <g>
            {ap.acessorios
                .filter((a) => DE_CORPO.includes(a))
                .map((a) => (
                    <Um key={a} a={a} />
                ))}
        </g>
    );
}

export function Nariz({ ap, sombra }: { ap: Aparencia; sombra: string }) {
    switch (ap.nariz) {
        case 'grande':
            return <path d="M60 50Q55 60 58 62Q62 63 64 60" fill="none" stroke={sombra} strokeWidth="1.8" strokeLinecap="round" />;
        case 'redondo':
            return <ellipse cx="60" cy="59" rx="3.4" ry="2.4" fill={sombra} />;
        default:
            return <path d="M60 55Q57.5 59.5 61.5 60" fill="none" stroke={sombra} strokeWidth="1.6" strokeLinecap="round" />;
    }
}

/** Pelos do rosto: ficam entre o nariz e a boca (a boca vem por cima). */
export function Pelos({ ap }: { ap: Aparencia }) {
    const h = ap.cabelo.cor;
    const bigode = <path d="M49 64Q54 58 60 61.5Q66 58 71 64Q66 66.5 60 64Q54 66.5 49 64Z" fill={h} {...C} />;
    switch (ap.pelos) {
        case 'bigode':
            return bigode;
        case 'cavanhaque':
            return (
                <g>
                    <path d="M52 72Q60 84 68 72Q60 77 52 72Z" fill={h} {...C} />
                    <path d="M52 64Q60 60 68 64" fill="none" stroke={h} strokeWidth="2.2" strokeLinecap="round" />
                </g>
            );
        case 'barba':
            return (
                <g>
                    <path d="M36 52Q35 80 60 84Q85 80 84 52Q83 68 74 71Q60 75 46 71Q37 68 36 52Z" fill={h} {...C} />
                    {bigode}
                </g>
            );
        case 'barba_rala':
            return <path d="M37 56Q37 79 60 82Q83 79 83 56Q81 69 72 72Q60 75 48 72Q39 69 37 56Z" fill={h} opacity="0.32" />;
        default:
            return null;
    }
}
