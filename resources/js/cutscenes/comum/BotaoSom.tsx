import { alternarSom, useSomLigado } from './som';

/**
 * O único botão de som do jogo. Fica na barra do diálogo, que aparece em todas as cenas (inclusive nas idas),
 * e muda o mesmo interruptor que todos os palcos escutam. `className` só troca o visual (barra do diálogo,
 * bancadas de dev).
 */
export default function BotaoSom({ className = 'dialogo-ferramenta' }: { className?: string }) {
    const ligado = useSomLigado();
    return (
        <button
            type="button"
            className={className}
            aria-pressed={ligado}
            onClick={alternarSom}
            title={ligado ? 'Desligar o som' : 'Ligar o som'}
        >
            {ligado ? 'Som: ligado' : 'Som: desligado'}
        </button>
    );
}
