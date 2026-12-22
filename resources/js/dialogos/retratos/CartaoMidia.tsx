/**
 * Mídia do cartão "Quem foi" (docs/dialogos/README.md, campos `cartao` e `midia`).
 *
 * Pessoas reais nunca ganham retrato: aqui não há rosto, olho nem boca, nem
 * traço que imite a aparência de alguém. A silhueta é sempre a mesma forma
 * genérica; capa, pôster, logo e tela mostram só as iniciais, em letra grande
 * (o nome, os anos e a fonte vão no texto do cartão, fora do desenho); o logo
 * é um monograma inventado, nunca a marca real.
 */
import { useId } from 'react';

import { AMBAR, CONTORNO, PAPEL, SUPERFICIE, TINTA, corValida, escurecer, hash } from './cores';

export const TIPOS_MIDIA = ['silhueta', 'capa_de_livro', 'logo', 'pagina', 'poster', 'tela'] as const;
export type TipoMidia = (typeof TIPOS_MIDIA)[number];

export function ehTipoMidia(valor: string): valor is TipoMidia {
    return (TIPOS_MIDIA as readonly string[]).includes(valor);
}

export interface CartaoMidiaProps {
    /** Campo `midia` do nó. Valor desconhecido vira silhueta. */
    tipo: string;
    /** Nome da pessoa (quem_foi[].nome), usado só como texto. */
    nome: string;
    /** quem_foi[].anos, por exemplo "1906–1992". */
    anos?: string;
    /** Título opcional (livro, página, tela); entra só no rótulo acessível. */
    titulo?: string;
    /** Cor de destaque; padrão âmbar. */
    cor?: string;
    tamanho?: number; // px, padrão 128
}

const ROTULO: Record<TipoMidia, string> = {
    silhueta: 'silhueta',
    capa_de_livro: 'capa de livro',
    logo: 'logo',
    pagina: 'página',
    poster: 'pôster',
    tela: 'tela',
};

const MONO = 'var(--hello-fonte-mono, "IBM Plex Mono", ui-monospace, monospace)';
const UI = 'var(--hello-fonte-ui, "Space Grotesk", system-ui, sans-serif)';
const RETRO = 'var(--hello-fonte-retro, VT323, monospace)';

function iniciais(nome: string): string {
    const partes = nome
        .replace(/[^\p{L}\s.-]/gu, ' ')
        .split(/\s+/)
        .filter((p) => p.length > 0 && p[0] === p[0].toUpperCase());
    const letras = partes.length > 1 ? [partes[0], partes[partes.length - 1]] : partes;
    return letras.map((p) => p[0]).join('').slice(0, 2) || '?';
}

function Silhueta({ cor }: { cor: string }) {
    return (
        <g>
            <rect width="120" height="120" fill={escurecer(cor, 0.55)} />
            <circle cx="60" cy="56" r="46" fill={cor} opacity="0.35" />
            {/* forma genérica, igual para todas as pessoas */}
            <path d="M60 24C47 24 40 34 40 46C40 58 48 68 60 68C72 68 80 58 80 46C80 34 73 24 60 24ZM18 122C20 96 36 82 60 82C84 82 100 96 102 122Z" fill={TINTA} />
            <text x="96" y="40" textAnchor="middle" style={{ fontFamily: UI }} fontSize="26" fontWeight="700" fill={PAPEL} opacity="0.9">
                ?
            </text>
        </g>
    );
}

function CapaDeLivro({ cor, nome }: { cor: string; nome: string }) {
    return (
        <g>
            <rect width="120" height="120" fill={SUPERFICIE} />
            <rect x="28" y="10" width="68" height="100" rx="2" fill={cor} stroke={CONTORNO} strokeWidth="1.6" />
            <rect x="28" y="10" width="9" height="100" fill={escurecer(cor, 0.3)} stroke={CONTORNO} strokeWidth="1.6" />
            <rect x="44" y="20" width="46" height="3" fill={TINTA} />
            <text x="66" y="58" textAnchor="middle" style={{ fontFamily: UI }} fontSize="24" fontWeight="700" fill={TINTA}>
                {iniciais(nome)}
            </text>
            <rect x="44" y="74" width="46" height="18" fill={PAPEL} opacity="0.85" />
            <path d="M50 83h8m4 0h8m4 0h10" stroke={TINTA} strokeWidth="2.4" />
            <rect x="44" y="98" width="30" height="3" fill={TINTA} />
        </g>
    );
}

function Logo({ cor, nome }: { cor: string; nome: string }) {
    const forma = hash(nome) % 3;
    return (
        <g>
            <rect width="120" height="120" fill={SUPERFICIE} />
            {forma === 0 && <circle cx="60" cy="60" r="40" fill={cor} stroke={CONTORNO} strokeWidth="2" />}
            {forma === 1 && <rect x="22" y="22" width="76" height="76" rx="14" fill={cor} stroke={CONTORNO} strokeWidth="2" />}
            {forma === 2 && <path d="M60 18L96 39V81L60 102L24 81V39Z" fill={cor} stroke={CONTORNO} strokeWidth="2" />}
            <text x="60" y="72" textAnchor="middle" style={{ fontFamily: MONO }} fontSize="32" fontWeight="600" fill={TINTA}>
                {iniciais(nome)}
            </text>
        </g>
    );
}

function Pagina({ cor }: { cor: string }) {
    return (
        <g>
            <rect width="120" height="120" fill={SUPERFICIE} />
            <path d="M20 8H88L102 22V114H20Z" fill={PAPEL} stroke={CONTORNO} strokeWidth="1.6" />
            <path d="M88 8V22H102Z" fill="#A9A79F" stroke={CONTORNO} strokeWidth="1.2" />
            <rect x="28" y="20" width="44" height="6" fill={TINTA} />
            <rect x="28" y="32" width="26" height="3" fill="#59606E" />
            <rect x="28" y="42" width="56" height="3" fill={cor} />
            {[52, 60, 68, 76, 84, 92, 100].map((y, i) => (
                <rect key={y} x="28" y={y} width={i % 3 === 2 ? 40 : 64} height="3" fill="#9AA0B0" />
            ))}
        </g>
    );
}

function Poster({ cor, nome }: { cor: string; nome: string }) {
    return (
        <g>
            <rect width="120" height="120" fill={escurecer(cor, 0.6)} />
            <rect x="22" y="6" width="76" height="108" fill={cor} stroke={CONTORNO} strokeWidth="1.6" />
            <circle cx="60" cy="38" r="20" fill={PAPEL} opacity="0.9" />
            <path d="M48 38h24M60 26v24" stroke={TINTA} strokeWidth="3" />
            <text x="60" y="88" textAnchor="middle" style={{ fontFamily: UI }} fontSize="26" fontWeight="700" fill={TINTA}>
                {iniciais(nome)}
            </text>
            <rect x="34" y="98" width="52" height="3" fill={TINTA} />
            <circle cx="26" cy="10" r="2" fill={AMBAR} stroke={CONTORNO} />
            <circle cx="94" cy="10" r="2" fill={AMBAR} stroke={CONTORNO} />
        </g>
    );
}

function Tela({ cor, nome, clipId }: { cor: string; nome: string; clipId: string }) {
    return (
        <g>
            <rect width="120" height="120" fill={SUPERFICIE} />
            <rect x="8" y="12" width="104" height="80" rx="8" fill="#DCCFA8" stroke={CONTORNO} strokeWidth="1.6" />
            <rect x="15" y="18" width="90" height="66" rx="6" fill="#07130B" />
            <clipPath id={clipId}>
                <rect x="15" y="18" width="90" height="66" rx="6" />
            </clipPath>
            <g clipPath={`url(#${clipId})`} style={{ fontFamily: RETRO }} fill={cor}>
                <text x="22" y="48" fontSize="22">
                    {`> ${iniciais(nome)}`}
                </text>
                <rect x="22" y="58" width="50" height="3" opacity="0.7" />
                <rect x="22" y="66" width="34" height="3" opacity="0.7" />
                <rect x="60" y="64" width="6" height="8" />
            </g>
            <rect x="46" y="92" width="28" height="8" fill="#A89B76" stroke={CONTORNO} strokeWidth="1.2" />
            <rect x="28" y="100" width="64" height="8" rx="2" fill="#CDBF98" stroke={CONTORNO} strokeWidth="1.2" />
        </g>
    );
}

export default function CartaoMidia({ tipo, nome, anos, titulo, cor, tamanho = 128 }: CartaoMidiaProps) {
    const base = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const t: TipoMidia = ehTipoMidia(tipo) ? tipo : 'silhueta';
    const c = corValida(cor ?? AMBAR);
    let miolo;
    switch (t) {
        case 'silhueta':
            miolo = <Silhueta cor={c} />;
            break;
        case 'capa_de_livro':
            miolo = <CapaDeLivro cor={c} nome={nome} />;
            break;
        case 'logo':
            miolo = <Logo cor={c} nome={nome} />;
            break;
        case 'pagina':
            miolo = <Pagina cor={c} />;
            break;
        case 'poster':
            miolo = <Poster cor={c} nome={nome} />;
            break;
        case 'tela':
            miolo = <Tela cor={c} nome={nome} clipId={`${base}-tela`} />;
            break;
    }
    return (
        <svg
            className="cartao-midia"
            role="img"
            aria-label={`${ROTULO[t]}: ${titulo ? `${titulo}, ` : ''}${nome}${anos ? `, ${anos}` : ''}`}
            width={tamanho}
            height={tamanho}
            viewBox="0 0 120 120"
            data-midia={t}
        >
            <clipPath id={`${base}-moldura`}>
                <rect width="120" height="120" rx="12" />
            </clipPath>
            <g clipPath={`url(#${base}-moldura)`}>{miolo}</g>
            <rect x="0.75" y="0.75" width="118.5" height="118.5" rx="11.5" fill="none" stroke={c} strokeOpacity="0.55" strokeWidth="1.5" />
        </svg>
    );
}
