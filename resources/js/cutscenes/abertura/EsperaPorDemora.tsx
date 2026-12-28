import EsperaDoServidor from './EsperaDoServidor';
import './espera.css';
import { useEsperaDoServidor } from './useEsperaDoServidor';
import type { OpcoesDaEspera } from './useEsperaDoServidor';

/**
 * A tela de espera ligada às páginas: fica invisível enquanto o Laravel responde rápido e cobre a página
 * (com o PC de 1985 contando a memória, em laço) quando ele demora, até a resposta chegar.
 * Use uma vez por página, de preferência no fim do JSX.
 */
export default function EsperaPorDemora({ reduzirMovimento, ...opcoes }: { reduzirMovimento: boolean } & OpcoesDaEspera) {
    const estado = useEsperaDoServidor(opcoes);
    if (estado === 'oculta') {
        return null;
    }
    return (
        <div className="espera-servidor" role="status" aria-live="polite" aria-label="Aguardando o servidor">
            <div className="espera-servidor__quadro">
                <EsperaDoServidor pronto={estado === 'pronta'} reduzirMovimento={reduzirMovimento} />
            </div>
        </div>
    );
}
