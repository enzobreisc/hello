import type { ExecucaoDoAgente as Execucao } from '../tipos';

const ROTULO = { pensamento: 'pensou', ferramenta: 'usou', resposta: 'respondeu' } as const;

/**
 * O que o agente fez: passos, ferramentas e custo. Recebe a execução inteira ou aos poucos (streaming):
 * a lista é uma região `aria-live`, então cada passo novo é anunciado sem tirar o foco do jogador.
 */
export default function ExecucaoDoAgente({ execucao, limiteDeTokens = 10000, aoVivo = false }: { execucao: Execucao; limiteDeTokens?: number; aoVivo?: boolean }) {
    const usados = (execucao.tokens?.entrada ?? 0) + (execucao.tokens?.saida ?? 0);
    const emAndamento = aoVivo && execucao.concluida !== true;

    return (
        <section className="execucao" aria-label="Execução do agente">
            <header className="execucao-cabecalho">
                <h3>Execução do agente</h3>
                <p className="suave">
                    {execucao.passos.length} {execucao.passos.length === 1 ? 'passo' : 'passos'}
                    {execucao.tokens && ` · ${usados.toLocaleString('pt-BR')} de ${limiteDeTokens.toLocaleString('pt-BR')} tokens`}
                    {execucao.custo !== undefined && ` · custo US$ ${execucao.custo.toFixed(4).replace('.', ',')}`}
                </p>
            </header>
            {execucao.gravada && (
                <p className="aviso aviso-info" role="status">
                    A cota de IA de hoje acabou: esta é uma execução gravada, com o mesmo formato da ao vivo.
                </p>
            )}
            <ol className="execucao-passos" aria-live="polite" aria-busy={emAndamento}>
                {execucao.passos.map((p) => (
                    <li key={p.n} className={`passo passo-${p.tipo}`}>
                        <span className="passo-tipo">
                            {p.n}. {ROTULO[p.tipo]}
                            {p.ferramenta && <code className="passo-ferramenta"> {p.ferramenta}</code>}
                        </span>
                        {p.argumentos && <code className="passo-args">{p.argumentos}</code>}
                        {p.texto && <span className="passo-texto">{p.texto}</span>}
                        {p.resultado && <code className="passo-resultado">{p.resultado}</code>}
                        {p.tokens !== undefined && <span className="suave passo-tokens">{p.tokens} tokens</span>}
                    </li>
                ))}
                {emAndamento && (
                    <li className="passo passo-espera">
                        <span className="girando" aria-hidden="true" /> o agente está trabalhando…
                    </li>
                )}
            </ol>
        </section>
    );
}

/** Reconhece uma execução de agente vinda do `exemplo` da resposta. */
export function ehExecucao(v: unknown): v is Execucao {
    return typeof v === 'object' && v !== null && Array.isArray((v as Execucao).passos) && !('instrucoes' in v);
}
