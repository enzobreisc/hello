import { EditorDeCodigo } from '../editor';
import type { PropsDoLayout } from './Comum';
import type { ConfigDaEpoca } from './epocas';
import CascaDaFase from './casca/CascaDaFase';
import type { Jogo } from './useJogo';

/**
 * A página que o código do jogador montou, no navegador de mentira. O HTML vem de código hostil: entra só numa
 * moldura isolada (`sandbox` vazio: sem script, sem formulário, sem acesso à página do jogo).
 */
export function PaginaDoNavegador({ jogo }: { jogo: Jogo }) {
    const l = jogo.local;
    if (!l) return <p className="p-pagina-vazia">Aperte “Enviar por FTP e atualizar” para ver a sua página.</p>;
    const html = l.saida.join('\n');
    return <iframe title="A sua página, como o visitante vê" className="p-moldura" sandbox="" referrerPolicy="no-referrer" srcDoc={`<!doctype html><meta charset="utf-8"><style>body{font:19px "Times New Roman",Times,serif;margin:20px 24px;color:#101218}h1{font-size:34px}</style>${html}`} />;
}

/** O aviso do navegador sobre o resultado, com a cor do protótipo (vermelho e verde, texto branco). */
function Faixa({ jogo }: { jogo: Jogo }) {
    const l = jogo.local;
    if (!l) return null;
    const ok = l.resultados.filter((r) => r.passou).length;
    const tudo = ok === l.resultados.length && l.resultados.length > 0;
    const motivo = l.erroDeCodigo ?? (l.interrompido ? 'o script passou do limite de tempo' : null);
    return (
        <p className={`p-faixa ${tudo ? 'ok' : 'erro'}`} role="status">
            {motivo ? `O script não rodou: ${motivo.replace(/[.\s]+$/, '')}.` : `Testes: ${ok} de ${l.resultados.length} OK.`}
        </p>
    );
}

/** A aba "Página" do console: a barra de endereço do navegador, a página montada e o aviso dos testes. */
function AbaDaPagina({ jogo, config }: { jogo: Jogo; config: ConfigDaEpoca }) {
    return (
        <div className="p-navegador">
            <div className="p-endereco">
                <span>Local:</span>
                <span className="p-url">http://localhost/{config.arquivo}</span>
            </div>
            <div className="p-pagina">
                <PaginaDoNavegador jogo={jogo} />
            </div>
            <Faixa jogo={jogo} />
        </div>
    );
}

/** Fase 3 (2000): janelas com bisel sobre o fundo verde-azulado e um navegador de mentira, dentro da casca comum. */
export default function LayoutPhp(props: PropsDoLayout) {
    const { jogo, config } = props;
    const { tarefa } = jogo;

    return (
        <CascaDaFase
            {...props}
            classeDaFase="fase-php"
            cabecalhoDoManual="Guia de PHP: navegador"
            editor={
                <EditorDeCodigo
                    chave={tarefa.id}
                    valor={jogo.codigo}
                    onChange={jogo.setCodigo}
                    hl={tarefa.hl}
                    linguagem={config.linguagem}
                    numeros={config.numeros}
                    rotulo={`Código PHP de ${tarefa.nome}`}
                    aoExecutar={() => void jogo.executar()}
                />
            }
            // Quando o script não rodou, a página não existe: o rótulo avisa, porque o motivo só aparece nesta aba.
            abasDoConsole={[{ id: 'pagina', rotulo: jogo.local?.erroDeCodigo || jogo.local?.interrompido ? 'Página: não rodou' : 'Página', conteudo: <AbaDaPagina jogo={jogo} config={config} /> }]}
        />
    );
}
