import type { TentativasDaEtapa } from '../tipos';

/** Difícil: quantas tentativas ainda restam nesta etapa. Quando acabam, a tela diz o que dá para fazer. */
export default function ContadorDeTentativas({ tentativas }: { tentativas: TentativasDaEtapa }) {
    const acabou = tentativas.restantes <= 0;
    return (
        <p className={acabou ? 'contador-tentativas contador-esgotado' : 'contador-tentativas'} role="status" aria-live="polite">
            <strong>
                Tentativas nesta etapa: {tentativas.usadas} de {tentativas.limite}
            </strong>
            {acabou ? (
                <span> As tentativas desta etapa acabaram. Troque de modo no seletor para continuar daqui.</span>
            ) : (
                <span className="suave"> ({tentativas.restantes === 1 ? 'resta 1' : `restam ${tentativas.restantes}`})</span>
            )}
        </p>
    );
}
