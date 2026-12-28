import { EditorDeCodigo } from '../editor';
import type { ExecucaoDeSql, TabelaDeResultado as Tabela } from '../tipos';
import type { PropsDoLayout } from './Comum';
import CascaDaFase from './casca/CascaDaFase';
import TabelaDeResultado from './TabelaDeResultado';

function ehTabela(v: unknown): v is Tabela {
    return typeof v === 'object' && v !== null && Array.isArray((v as Tabela).cols) && Array.isArray((v as Tabela).lin);
}

/** "Tabela" do console: o que a consulta devolveu (ou a tabela de partida da tarefa, antes da primeira execução). */
function TabelaDaConsulta({ tabela, mensagem }: { tabela: Tabela | null; mensagem: string }) {
    return (
        <>
            {tabela ? <TabelaDeResultado tabela={tabela} rotulo="Resultado da consulta" /> : <p className="casca-vazio">Execute a consulta para ver o resultado.</p>}
            {mensagem && <p className="sql-tempo">{mensagem}</p>}
        </>
    );
}

/** "Plano" do console: o EXPLAIN da consulta, linha por linha. */
function PlanoDaConsulta({ plano, mensagem }: { plano: Tabela | null; mensagem: string }) {
    return (
        <>
            {plano ? <TabelaDeResultado tabela={plano} rotulo="Plano de execução" /> : <p className="casca-vazio">Execute um EXPLAIN para ver o plano de execução.</p>}
            {mensagem && <p className="sql-tempo">{mensagem}</p>}
        </>
    );
}

/** Fase 4 (2005): o cliente de banco. A consulta no editor; a tabela e o plano do EXPLAIN são abas do console. */
export default function LayoutSql(props: PropsDoLayout) {
    const { jogo } = props;
    const { tarefa } = jogo;
    const exemplo = (jogo.resposta?.exemplo ?? null) as ExecucaoDeSql | null;
    // Depois de uma execução, só vale o que o servidor devolveu; antes, a tabela de partida da tarefa.
    const tabela = exemplo ? (ehTabela(exemplo.res) ? exemplo.res : null) : (tarefa.tela?.res ?? null);
    const plano = ehTabela(exemplo?.plano) ? exemplo.plano : null;
    const mensagem = typeof exemplo?.msg === 'string' ? exemplo.msg : (tarefa.tela?.msg ?? '');

    return (
        <CascaDaFase
            {...props}
            classeDaFase="fase-sql"
            cabecalhoDoManual="Manual do banco"
            dicaDoEditor="Ctrl+Enter executa a consulta."
            editor={
                <EditorDeCodigo
                    chave={tarefa.id}
                    valor={jogo.codigo}
                    onChange={jogo.setCodigo}
                    hl={tarefa.hl}
                    linguagem={props.config.linguagem}
                    numeros={props.config.numeros}
                    rotulo={`Consulta SQL de ${tarefa.nome}`}
                    aoExecutar={() => void jogo.executar()}
                />
            }
            abasDoConsole={[
                { id: 'tabela', rotulo: 'Tabela', conteudo: <TabelaDaConsulta tabela={tabela} mensagem={mensagem} /> },
                { id: 'plano', rotulo: 'Plano', conteudo: <PlanoDaConsulta plano={plano} mensagem={mensagem} /> },
            ]}
        />
    );
}
