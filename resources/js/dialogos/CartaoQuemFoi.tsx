import type { Midia, QuemFoi } from './tipos';

/**
 * Cartão "Quem foi". A mídia é uma ilustração genérica (silhueta, capa, logo, página,
 * pôster ou tela): nunca o retrato de uma pessoa real.
 */
export default function CartaoQuemFoi({ pessoa, midia }: { pessoa: QuemFoi; midia: Midia }) {
    let host = '';
    try {
        host = new URL(pessoa.fonte).hostname.replace(/^www\./, '');
    } catch {
        host = '';
    }

    return (
        <aside className="cartao-quem-foi" aria-label={`Quem foi: ${pessoa.nome}`} data-midia={midia}>
            <MidiaDoCartao midia={midia} />
            <div className="cartao-quem-foi__texto">
                <p className="cartao-quem-foi__rotulo">Quem foi</p>
                <h3>{pessoa.nome}</h3>
                <p className="cartao-quem-foi__anos">{pessoa.anos}</p>
                {host ? (
                    <a href={pessoa.fonte} target="_blank" rel="noopener noreferrer">
                        Fonte: {host}
                    </a>
                ) : null}
            </div>
        </aside>
    );
}

const TINTA = '#101218';
const PAPEL = '#F2F0E8';
const AMBAR = '#FFB23E';

function MidiaDoCartao({ midia }: { midia: Midia }) {
    return (
        <svg className="cartao-quem-foi__midia" viewBox="0 0 120 150" width="96" height="120" aria-hidden="true" focusable="false">
            {midia === 'silhueta' && (
                <>
                    <rect width="120" height="150" rx="8" fill="#343846" />
                    <circle cx="60" cy="56" r="24" fill={TINTA} />
                    <path d="M16 150c0-34 20-54 44-54s44 20 44 54z" fill={TINTA} />
                </>
            )}
            {midia === 'capa_de_livro' && (
                <>
                    <rect x="10" y="4" width="100" height="142" rx="4" fill="#2D6CA2" />
                    <rect x="10" y="4" width="12" height="142" fill="#1F4B73" />
                    <rect x="34" y="30" width="62" height="8" fill={PAPEL} />
                    <rect x="34" y="46" width="44" height="8" fill={PAPEL} />
                    <rect x="34" y="112" width="30" height="6" fill={AMBAR} />
                </>
            )}
            {midia === 'logo' && (
                <>
                    <rect x="10" y="25" width="100" height="100" rx="22" fill={TINTA} stroke={AMBAR} strokeWidth="4" />
                    <path d="M46 55 28 75l18 20M74 55l18 20-18 20" fill="none" stroke={AMBAR} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
                </>
            )}
            {midia === 'pagina' && (
                <>
                    <path d="M18 6h64l24 24v114H18z" fill={PAPEL} />
                    <path d="M82 6v24h24z" fill="#A9A79F" />
                    {[48, 62, 76, 90, 104, 118].map((y) => (
                        <rect key={y} x="30" y={y} width={y % 28 === 0 ? 48 : 64} height="5" fill="#6B7080" />
                    ))}
                </>
            )}
            {midia === 'poster' && (
                <>
                    <rect x="14" y="6" width="92" height="138" fill="#7A2E5D" />
                    <rect x="22" y="14" width="76" height="122" fill="none" stroke={PAPEL} strokeWidth="3" />
                    <rect x="34" y="34" width="52" height="10" fill={PAPEL} />
                    <rect x="34" y="54" width="40" height="6" fill={AMBAR} />
                    <rect x="34" y="104" width="52" height="6" fill={PAPEL} />
                </>
            )}
            {midia === 'tela' && (
                <>
                    <rect x="8" y="22" width="104" height="82" rx="8" fill="#B9BCC8" />
                    <rect x="16" y="30" width="88" height="66" rx="3" fill="#07130B" />
                    <path d="M26 46l12 8-12 8" fill="none" stroke="#4FD977" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                    <rect x="46" y="64" width="18" height="5" fill="#4FD977" />
                    <rect x="44" y="104" width="32" height="14" fill="#B9BCC8" />
                    <rect x="30" y="118" width="60" height="8" rx="3" fill="#B9BCC8" />
                </>
            )}
        </svg>
    );
}
