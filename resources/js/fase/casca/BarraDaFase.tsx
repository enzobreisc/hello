import { Link } from '@inertiajs/react';
import type { CSSProperties } from 'react';

import type { FaseDoJogo } from '../../tipos';
import BarraDoModo from '../BarraDoModo';
import { marcaDaTarefa, nomeDaTarefa } from '../Comum';
import type { ConfigDaEpoca } from '../epocas';
import type { Jogo } from '../useJogo';

interface Props {
    fase: FaseDoJogo;
    jogo: Jogo;
    config: ConfigDaEpoca;
    celular: boolean;
}

const OCULTO_PARA_LEITOR: CSSProperties = {
    position: 'absolute',
    width: 1,
    height: 1,
    margin: -1,
    padding: 0,
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap',
    border: 0,
};

/** A barra de cima: marca, arquivo e ano, progresso (um segmento por tarefa, que também navega), modo e saída. */
export default function BarraDaFase({ fase, jogo, config, celular }: Props) {
    return (
        <header className="casca-topo">
            {/* O título da fase para o leitor de tela e o h1 da página; visualmente oculto, a barra mostra a marca e o arquivo. */}
            <h1 style={OCULTO_PARA_LEITOR}>{`Fase ${fase.numero} · ${fase.linguagem}`}</h1>
            <b className="casca-marca">
                hello<span>.*</span>
            </b>
            <span className="casca-arquivo">{celular ? config.arquivo.replace(/^hello\./, '') : `${config.arquivo} · ${fase.ano}`}</span>
            <nav className="casca-progresso" aria-label="Tarefas da fase">
                <ol>
                    {fase.tarefas.map((t, i) => {
                        const marca = marcaDaTarefa(jogo, t, i);
                        const estado = marca === 'OK' ? 'feita' : marca === '>>' ? 'atual' : 'adiante';
                        return (
                            <li key={t.id}>
                                <button
                                    type="button"
                                    className={`casca-segmento casca-segmento-${estado}`}
                                    aria-current={i === jogo.indice ? 'true' : undefined}
                                    aria-label={`Tarefa ${i + 1}: ${nomeDaTarefa(t)}${estado === 'feita' ? ', concluída' : ''}`}
                                    title={nomeDaTarefa(t)}
                                    onClick={() => jogo.irPara(i)}
                                >
                                    <span className="casca-segmento-n" aria-hidden="true">
                                        {i + 1}
                                    </span>
                                    <i aria-hidden="true" />
                                </button>
                            </li>
                        );
                    })}
                </ol>
                <span className="casca-contagem">
                    tarefa {jogo.indice + 1} de {jogo.totalDeTarefas}
                </span>
            </nav>
            <span className="casca-espaco" />
            <BarraDoModo jogo={jogo} compacta />
            <Link href="/spec" className="casca-sobre">
                Sobre o jogo
            </Link>
            <Link href="/" className="casca-sair" aria-label={config.rotuloInicio}>
                Sair
            </Link>
        </header>
    );
}
