import { Link } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

import { Aviso, rodaNoNavegador } from '../Comum';
import type { PropsDoLayout } from '../Comum';
import Resultados, { contarResultados } from '../Resultados';
import ResumoDaTarefa from '../ResumoDaTarefa';
import type { Jogo } from '../useJogo';
import { useTablist } from './useTablist';

/** Uma aba do console além de "Resultado" (em Assembly: "Saída" e "Registradores"). */
export interface AbaDoConsole {
    id: string;
    rotulo: string;
    conteudo: ReactNode;
}

export const ABA_DO_RESULTADO = 'resultado';

interface Props extends Omit<PropsDoLayout, 'fase'> {
    abas: AbaDoConsole[];
    ativa: string;
    onEscolher: (id: string) => void;
    /** No celular o resultado ganha atalhos para as outras partes. */
    onPedirPista?: () => void;
    onVerPassoAPasso?: () => void;
}

/** "Resultado 2/4": quantos testes passaram na última execução, ou só "Resultado" antes da primeira. */
export function rotuloDoResultado(jogo: Jogo): string {
    const r = jogo.resposta;
    if (!r || r.resultados.length === 0) return 'Resultado';
    const { passaram, total } = contarResultados(jogo.tarefa, r, jogo.etapaDoEnvio);
    return `Resultado ${passaram}/${total}`;
}

/**
 * O console embaixo do editor: resultado dos testes, mensagens do envio, etapa nova, resumo e o caminho para
 * seguir (próxima tarefa, fechar a fase), mais as abas que a fase trouxer. Nada disso aparece mais na coluna do pedido.
 */
export default function ConsoleDeResultado({ jogo, config, proxima, logado, abas, ativa, onEscolher, onPedirPista, onVerPassoAPasso }: Props) {
    const { tarefa } = jogo;
    const progresso = jogo.progressoDe(tarefa.id);
    const concluida = progresso.concluida;
    const resumo = jogo.resposta?.resumo ?? (concluida ? { modo: progresso.modo ?? jogo.modo, pontos: progresso.pontos ?? 0, com_ajuda: progresso.com_ajuda === true } : null);
    const ultima = jogo.indice === jogo.totalDeTarefas - 1;
    const faseFeita = jogo.faseConcluida || jogo.resposta?.fase_concluida === true;
    const todas = [{ id: ABA_DO_RESULTADO, rotulo: rotuloDoResultado(jogo) }, ...abas];
    const painel = useRef<HTMLDivElement>(null);
    const fechamento = useRef<HTMLDivElement>(null);
    // Executar leva o console ao topo, onde ficam o aviso de etapa e o resumo; tarefa concluída rola até o fechamento
    // (resumo e "Próxima tarefa"), que num console baixo ficava escondido embaixo.
    useEffect(() => {
        const p = painel.current;
        if (!p) return;
        const tipo = jogo.envio.tipo;
        if (tipo === 'ocioso') return;
        if (tipo === 'pronto' && jogo.resposta?.concluida && fechamento.current?.scrollIntoView) {
            fechamento.current.scrollIntoView({ block: 'nearest' });
        } else {
            p.scrollTop = 0;
        }
    }, [jogo.envio, jogo.resposta]);
    const teclado = useTablist(
        todas.map((a) => a.id),
        ativa,
        onEscolher,
        'aba-console',
    );

    return (
        <div className="casca-console-miolo">
            <div className="casca-abas casca-abas-console" role="tablist" aria-label="Console" onKeyDown={teclado}>
                {todas.map((a) => (
                    <button
                        key={a.id}
                        type="button"
                        role="tab"
                        id={`aba-console-${a.id}`}
                        aria-selected={ativa === a.id}
                        aria-controls={`casca-console-${a.id}`}
                        tabIndex={ativa === a.id ? 0 : -1}
                        onClick={() => onEscolher(a.id)}
                    >
                        {a.rotulo}
                    </button>
                ))}
            </div>

            <div id={`casca-console-${ABA_DO_RESULTADO}`} role="tabpanel" aria-labelledby={`aba-console-${ABA_DO_RESULTADO}`} className="casca-console-painel" tabIndex={0} hidden={ativa !== ABA_DO_RESULTADO} ref={painel}>
                {jogo.etapaNova !== null && (
                    <p className="aviso aviso-ok aviso-etapa" role="status">
                        Você venceu uma etapa. O código inicial da etapa {jogo.etapaNova} é outro (e troca o que está no editor).{' '}
                        <button type="button" className="aviso-acao" onClick={jogo.carregarEtapa}>
                            Carregar etapa {jogo.etapaNova}
                        </button>
                    </p>
                )}
                <Aviso jogo={jogo} logado={logado} />
                {jogo.resposta ? (
                    <Resultados tarefa={tarefa} resposta={jogo.resposta} etapaEnviada={jogo.etapaDoEnvio} />
                ) : (
                    <p className="casca-vazio">Nenhum resultado ainda. Execute o programa para ver os testes{rodaNoNavegador(jogo) ? ' (a correção roda no seu navegador)' : ''}.</p>
                )}
                <div ref={fechamento}>
                    {concluida && resumo && <ResumoDaTarefa resumo={resumo} modoAtual={jogo.preferencia} foraDoRanking={rodaNoNavegador(jogo)} />}
                    <div className="casca-seguir">
                        {concluida && !ultima && (
                            <button type="button" className="botao-era acao-proxima" onClick={jogo.proximaTarefa}>
                                {config.rotuloProxima}
                            </button>
                        )}
                        {faseFeita && (
                            <Link href={proxima} className="botao-era acao-proxima">
                                {config.rotuloFechar}
                            </Link>
                        )}
                        {onPedirPista && !concluida && jogo.modo !== 'dificil' && (
                            <button type="button" className="botao-era vazado" onClick={onPedirPista}>
                                Pedir pista
                            </button>
                        )}
                        {onVerPassoAPasso && (
                            <button type="button" className="botao-era vazado" onClick={onVerPassoAPasso}>
                                Ver o passo a passo
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {abas.map((a) => (
                <div key={a.id} id={`casca-console-${a.id}`} role="tabpanel" aria-labelledby={`aba-console-${a.id}`} className="casca-console-painel" tabIndex={0} hidden={ativa !== a.id}>
                    {ativa === a.id && a.conteudo}
                </div>
            ))}
        </div>
    );
}
