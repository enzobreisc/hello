import { EditorDeCodigo } from '../editor';
import { tracoDa } from './Comum';
import type { PropsDoLayout } from './Comum';
import CascaDaFase from './casca/CascaDaFase';
import { FLAGS, REGISTRADORES, hex } from './reprodutor';
import type { Traco as TracoDoServidor } from './reprodutor';
import Traco from './Traco';

/** "Saída" do console: o que o programa imprimiu na última execução. */
function SaidaDoPrograma({ traco }: { traco: TracoDoServidor | null }) {
    if (traco === null) return <p className="casca-vazio">Execute o programa para ver o que ele imprime.</p>;
    if (traco.status === 'erro_de_montagem') return <p className="casca-vazio">O programa não montou: veja o resultado.</p>;
    const saida = traco.final?.saida ?? '';
    return <pre className="casca-saida">{saida === '' ? '(o programa não imprimiu nada)' : saida}</pre>;
}

/** "Registradores" do console: o estado em que a última execução terminou. */
function RegistradoresDoPrograma({ traco }: { traco: TracoDoServidor | null }) {
    if (traco === null || traco.final === null) return <p className="casca-vazio">Execute o programa para ver os registradores no fim.</p>;
    return (
        <>
            <dl className="casca-registradores" aria-label="Registradores no fim da execução">
                {REGISTRADORES.map((nome) => (
                    <div key={nome}>
                        <dt>{nome}</dt>
                        <dd>
                            {hex(traco.final?.registradores[nome] ?? 0)} <span className="dec">{traco.final?.registradores[nome] ?? 0}</span>
                        </dd>
                    </div>
                ))}
            </dl>
            <p className="casca-flags" aria-label="Flags no fim da execução">
                {FLAGS.map((nome) => `${nome}=${traco.final?.flags[nome] ?? 0}`).join('  ')}
            </p>
        </>
    );
}

/** Fase 1 (1985): o micro com monitor CRT, o papel e a mesa de madeira, dentro da casca comum das fases. */
export default function LayoutAssembly(props: PropsDoLayout) {
    const { jogo, config } = props;
    const { tarefa } = jogo;
    const traco = tracoDa(jogo);

    return (
        <CascaDaFase
            {...props}
            classeDaFase="fase-asm"
            cabecalhoDoManual="MANUAL DO MONTADOR 1985"
            dicaDoEditor="Ctrl+Enter monta e executa. Esc e depois Tab saem do editor."
            editor={
                <EditorDeCodigo
                    chave={tarefa.id}
                    valor={jogo.codigo}
                    onChange={jogo.setCodigo}
                    hl={tarefa.hl}
                    linguagem={config.linguagem}
                    numeros={config.numeros}
                    rotulo={`Código Assembly de ${tarefa.nome}`}
                    aoExecutar={() => void jogo.executar()}
                    linhaComErro={traco?.status === 'erro_de_montagem' ? (traco.erro?.linha ?? null) : null}
                    devolverFocoQuando={jogo.resposta}
                />
            }
            abasDoEditor={[
                {
                    id: 'passo-a-passo',
                    rotulo: 'Passo a passo',
                    // Sempre aberta: antes da primeira execução ela explica por que ainda está vazia, em vez de parecer quebrada.
                    conteudo: traco !== null ? (
                        <Traco traco={traco} />
                    ) : (
                        <p className="casca-vazio">O passo a passo mostra, instrução por instrução, o que o seu programa fez. Ele só existe depois da primeira execução: volte ao código e use “Montar e executar”.</p>
                    ),
                },
            ]}
            abasDoConsole={[
                { id: 'saida', rotulo: 'Saída', conteudo: <SaidaDoPrograma traco={traco} /> },
                { id: 'registradores', rotulo: 'Registradores', conteudo: <RegistradoresDoPrograma traco={traco} /> },
            ]}
        />
    );
}
