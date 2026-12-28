import { EditorDeCodigo } from '../editor';
import type { PropsDoLayout } from './Comum';
import CascaDaFase from './casca/CascaDaFase';
import type { Jogo } from './useJogo';

/** O mapa de testes: uma célula por teste, como as células da memória do protótipo. Nada aqui é inventado: vem da última execução. */
function MapaDeTestes({ jogo }: { jogo: Jogo }) {
    const testes = jogo.tarefa.etapas.flatMap((e) => e.testes);
    const feitos = new Map((jogo.local?.resultados ?? []).map((r) => [r.id, r.passou]));
    return (
        <ul className="c-celulas" aria-label="Testes, na ordem">
            {testes.map((t) => {
                const v = feitos.get(t.id);
                const estado = v === undefined ? 'vazio' : v ? 'passou' : 'falhou';
                const [, e, n] = /-e(\d+)-t(\d+)$/.exec(t.id) ?? [];
                return (
                    <li key={t.id} className={`c-celula ${estado}`}>
                        <span className="c-celula-valor" aria-hidden="true">
                            {v === undefined ? '--' : v ? 'OK' : 'ERRO'}
                        </span>
                        <span className="c-celula-nome">
                            e{e}.t{n}
                            <span className="visualmente-oculto">: {v === undefined ? 'ainda não rodou' : v ? 'passou' : 'não passou'}</span>
                        </span>
                    </li>
                );
            })}
        </ul>
    );
}

/** A janela de mensagens: compilação, o que o programa imprimiu e o desafio do Difícil. */
function Saida({ jogo }: { jogo: Jogo }) {
    const l = jogo.local;
    if (!l)
        return (
            <div className="c-saida-texto">
                <p className="c-saida-linha">Pronto para compilar.</p>
            </div>
        );
    const falhas = l.resultados.filter((r) => !r.passou).length;
    return (
        <div role="log" aria-live="polite" className="c-saida-texto">
            {l.erroDeCodigo ? <p className="c-saida-linha erro">{l.erroDeCodigo}</p> : <p className="c-saida-linha">Compilado sem erros. {l.resultados.length - falhas} de {l.resultados.length} testes OK.</p>}
            {l.interrompido && <p className="c-saida-linha erro">Interrompido: passou do limite de tempo.</p>}
            {l.saida.map((linha, i) => (
                <p key={i} className="c-saida-linha">
                    {linha}
                </p>
            ))}
            {l.desafio.filter((d) => !d.passou).map((d) => (
                <p key={d.chave} className="c-saida-linha erro">
                    Desafio: {d.descricao}
                </p>
            ))}
        </div>
    );
}

/** Fase 2 (1989): o compilador em tela azul, dentro da casca comum. O editor e a moldura de dupla linha são de 1989. */
export default function LayoutC(props: PropsDoLayout) {
    const { jogo, config } = props;
    const { tarefa } = jogo;
    const testes = tarefa.etapas.reduce((n, e) => n + e.testes.length, 0);
    const passaram = (jogo.local?.resultados ?? []).filter((r) => r.passou).length;

    return (
        <CascaDaFase
            {...props}
            classeDaFase="fase-c"
            cabecalhoDoManual="Ajuda"
            editor={
                <EditorDeCodigo
                    chave={tarefa.id}
                    valor={jogo.codigo}
                    onChange={jogo.setCodigo}
                    hl={tarefa.hl}
                    linguagem={config.linguagem}
                    numeros={config.numeros}
                    rotulo={`Código C de ${tarefa.nome}`}
                    aoExecutar={() => void jogo.executar()}
                />
            }
            abasDoConsole={[
                // O erro de compilação só aparece na Saída (o resultado dos testes não traz o motivo): o rótulo avisa.
                { id: 'saida', rotulo: jogo.local?.erroDeCodigo || jogo.local?.interrompido ? 'Saída: erro' : 'Saída', conteudo: <Saida jogo={jogo} /> },
                { id: 'testes', rotulo: `Testes ${passaram}/${testes}`, conteudo: <MapaDeTestes jogo={jogo} /> },
            ]}
        />
    );
}
