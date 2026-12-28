import type { ConfigDaEpoca } from '../epocas';
import type { Jogo } from '../useJogo';
import { useCelular } from './useCelular';
import { useToque } from './useToque';

/** O ▶ Executar: o mesmo botão (mesmo nome, mesmas travas) na barra do editor e na barra fixa do celular. */
export default function BotaoExecutar({ jogo, config, logado, classe }: { jogo: Jogo; config: ConfigDaEpoca; logado: boolean; classe: string }) {
    const livre = !jogo.enviando && jogo.espera === 0;
    // Sem teclado (toque ou tela de celular) o atalho só ocupa lugar e faz o nome do botão quebrar em duas linhas.
    const toque = useToque();
    const celular = useCelular();
    const semTeclado = toque || celular;
    return (
        <button
            type="button"
            className={`casca-executar ${classe}`}
            onClick={() => void jogo.executar()}
            disabled={!logado || jogo.enviando || jogo.espera > 0 || jogo.semTentativas}
            aria-keyshortcuts="Control+Enter Meta+Enter"
            aria-busy={jogo.enviando}
        >
            <span aria-hidden="true">▶</span>
            {jogo.enviando ? 'Corrigindo…' : jogo.espera > 0 ? `Espere ${jogo.espera} s` : config.rotuloExecutar}
            {livre && !semTeclado && <kbd className="atalho">Ctrl+Enter</kbd>}
        </button>
    );
}
