import { EditorDeCodigo } from '../editor';
import type { ExecucaoDoAgente as Execucao, TelaInicial } from '../tipos';
import type { PropsDoLayout } from './Comum';
import CascaDaFase from './casca/CascaDaFase';
import ExecucaoDoAgente, { CotaDoAgente, ehExecucao } from './ExecucaoDoAgente';
import { ControleDaPartida } from './PainelDaPartida';
import { usePartida } from './usePartida';

/** A frota: relógio da sexta e os agentes com o estado de cada um. Mora no fim da coluna do pedido. */
function FrotaDeAgentes({ tela }: { tela: TelaInicial | null | undefined }) {
    const agentes = tela?.ags ?? [];
    if (!tela?.hora && agentes.length === 0) return null;
    return (
        <section className="ia-frota" aria-label="Frota de agentes">
            {tela?.hora && (
                <p className="suave ia-relogio">
                    Sexta, {tela.hora} · cliente apresenta às 18:00 · {tela.tok ?? '0'} de 10.000 tokens
                </p>
            )}
            {agentes.length > 0 && (
                <ul>
                    {agentes.map((a) => (
                        <li key={a.n}>
                            <span className="agente-nome">
                                <span className="agente-bolinha" style={{ background: a.c }} aria-hidden="true" /> {a.n}
                            </span>
                            <code className="agente-branch">{a.b}</code>
                            <span className="agente-estado" style={{ color: a.c }}>
                                {a.s}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

/** Fase 6 (2026): o texto do agente no editor e, no console, a execução, a cota e a partida, dentro da casca comum. */
export default function LayoutIa(props: PropsDoLayout) {
    const { jogo, config, logado } = props;
    const { tarefa } = jogo;
    const tela = tarefa.tela;
    const exemplo = jogo.resposta?.exemplo;
    const partida = usePartida();
    const doEnvio: Execucao | null = jogo.enviando && jogo.passosAoVivo.length > 0 ? { passos: jogo.passosAoVivo } : ehExecucao(exemplo) ? exemplo : null;
    const gravada = partida.execucao?.gravada === true;

    return (
        <CascaDaFase
            {...props}
            config={{ ...config, rotuloExecutar: tela?.acao ?? config.rotuloExecutar }}
            classeDaFase="fase-ia"
            cabecalhoDoManual="guia.md"
            dicaDoEditor="Ctrl+Enter executa. Esc e depois Tab saem do editor."
            pedidoExtra={<FrotaDeAgentes tela={tela} />}
            editor={
                <EditorDeCodigo
                    chave={tarefa.id}
                    valor={jogo.codigo}
                    onChange={jogo.setCodigo}
                    hl={tarefa.hl}
                    linguagem={config.linguagem}
                    rotulo={`Texto editável de ${tarefa.nome}`}
                    aoExecutar={() => void jogo.executar()}
                />
            }
            abasDoEditor={[
                {
                    id: 'terminal',
                    rotulo: 'Terminal',
                    desabilitada: !tela?.mid,
                    dica: 'Esta tarefa não tem terminal',
                    conteudo: tela?.mid && <pre className="terminal-texto">{tela.mid}</pre>,
                },
            ]}
            abasDoConsole={[
                {
                    id: 'agente',
                    rotulo: 'Execução do agente',
                    conteudo: (
                        <>
                            {(doEnvio !== null || jogo.enviando) && <ExecucaoDoAgente execucao={doEnvio ?? { passos: [] }} aoVivo={jogo.enviando} semCota />}
                            <ControleDaPartida partida={partida} logado={logado} cotaSeparada />
                        </>
                    ),
                },
                {
                    id: 'cota',
                    rotulo: gravada ? 'Cota · gravação' : 'Cota',
                    conteudo: <CotaDoAgente execucao={partida.execucao ?? doEnvio} />,
                },
            ]}
        />
    );
}
