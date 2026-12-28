import type { RascunhoRetomado } from '../useJogo';

/** "Retomei seu rascunho de 14:32. Descartar": o texto que voltou do navegador não entra em silêncio. */
export default function FaixaDoRascunho({ rascunho, onDescartar }: { rascunho: RascunhoRetomado | null; onDescartar: () => void }) {
    if (!rascunho) return null;
    const hora = rascunho.em === null ? null : new Date(rascunho.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return (
        <p className="casca-faixa-rascunho" role="status">
            <span>Retomei seu rascunho{hora ? ` de ${hora}` : ''}.</span>
            <button type="button" className="aviso-acao" onClick={onDescartar}>
                Descartar
            </button>
        </p>
    );
}
