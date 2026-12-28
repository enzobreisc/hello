import { alternarSom, useSomLigado } from './som';

/**
 * O único botão de som do jogo. Fica no canto da tela do diálogo, que aparece em todas as cenas (inclusive nas idas),
 * e muda o mesmo interruptor que todos os palcos escutam. Com `icone`, é um ícone pequeno; sem ele, mostra o texto,
 * como nas bancadas de dev. Em qualquer dos dois, o nome acessível é o que está escrito ("Som: ligado" ou
 * "Som: desligado"), sem `aria-pressed` nem `title` que digam outra coisa. `className` só troca o visual.
 */
export default function BotaoSom({ className = 'dialogo-ferramenta', icone = false }: { className?: string; icone?: boolean }) {
    const ligado = useSomLigado();
    const rotulo = ligado ? 'Som: ligado' : 'Som: desligado';
    return (
        <button type="button" className={className} aria-label={icone ? rotulo : undefined} onClick={alternarSom}>
            {icone ? (
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" />
                    {ligado ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
                </svg>
            ) : (
                rotulo
            )}
        </button>
    );
}
