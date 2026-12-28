import type { ExecucaoDoAgente as Execucao } from '../tipos';

const ROTULO = { pensamento: 'pensou', ferramenta: 'usou', resposta: 'respondeu' } as const;

const ESTADOS: Record<string, string> = {
    limite_de_passos: 'O agente parou no limite de passos da plataforma.',
    ferramenta_ausente: 'O agente tentou usar uma ferramenta que não existe, e a plataforma o parou.',
};

/**
 * O que o agente fez: passos, ferramentas e custo. Recebe a execução inteira ou aos poucos (streaming):
 * a lista é uma região `aria-live`, então cada passo novo é anunciado sem tirar o foco do jogador.
 */
export default function ExecucaoDoAgente({ execucao, limiteDeTokens = 10000, aoVivo = false, semCota = false }: { execucao: Execucao; limiteDeTokens?: number; aoVivo?: boolean; semCota?: boolean }) {
    const usados = (execucao.tokens?.entrada ?? 0) + (execucao.tokens?.saida ?? 0);
    const emAndamento = aoVivo && execucao.concluida !== true;
    // Vários itens podem ser da mesma rodada (um pedido ao modelo): contam-se as rodadas, não os itens.
    const rodadas = execucao.passos.some((p) => p.rodada !== undefined) ? new Set(execucao.passos.map((p) => p.rodada ?? 0)).size : execucao.passos.length;
    const cota = semCota ? undefined : execucao.cota;

    return (
        <section className="execucao" aria-label="Execução do agente">
            <header className="execucao-cabecalho">
                <h3>Execução do agente</h3>
                <p className="suave">
                    {rodadas}
                    {execucao.passosMax ? ` de ${execucao.passosMax}` : ''} {execucao.passosMax || rodadas !== 1 ? 'passos' : 'passo'}
                    {execucao.tokens && ` · ${usados.toLocaleString('pt-BR')} de ${limiteDeTokens.toLocaleString('pt-BR')} tokens`}
                    {execucao.custo !== undefined && ` · custo US$ ${execucao.custo.toFixed(4).replace('.', ',')}`}
                    {execucao.modelo && execucao.gravada !== true && ` · ${execucao.modelo}`}
                </p>
                {cota && (
                    <p className="suave execucao-cota">
                        Cota de hoje: {cota.usados} de {cota.limite} pedidos seus · {cota.globalUsados} de {cota.globalLimite} de todo mundo
                        {execucao.gravada ? ' (uma gravação não gasta cota)' : ''}
                    </p>
                )}
            </header>
            {execucao.gravada && !semCota && <AvisoDeGravacao execucao={execucao} />}
            {execucao.estado && ESTADOS[execucao.estado] && (
                <p className="aviso aviso-alerta" role="status">
                    {ESTADOS[execucao.estado]}
                </p>
            )}
            <ol className="execucao-passos" aria-live="polite" aria-busy={emAndamento}>
                {execucao.passos.map((p) => (
                    <li key={p.n} className={`passo passo-${p.tipo}`}>
                        <span className="passo-tipo">
                            {p.rodada ? `passo ${p.rodada} · ` : `${p.n}. `}
                            {ROTULO[p.tipo]}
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

function AvisoDeGravacao({ execucao }: { execucao: Execucao }) {
    return (
        <p className="aviso aviso-info" role="status">
            {execucao.aviso ?? 'Esta é uma execução gravada, com o mesmo formato da ao vivo.'}
        </p>
    );
}

/** O aviso de gravação e a cota do dia de uma execução (a aba "Cota" do console). */
export function CotaDoAgente({ execucao }: { execucao: Execucao | null }) {
    if (execucao === null) return <p className="casca-vazio">Veja o agente trabalhar para conferir a cota de hoje.</p>;
    const cota = execucao.cota;
    return (
        <section className="execucao execucao-cota-aba" aria-label="Cota do agente">
            {execucao.gravada && <AvisoDeGravacao execucao={execucao} />}
            {cota ? (
                <p className="execucao-cota">
                    Cota de hoje: {cota.usados} de {cota.limite} pedidos seus · {cota.globalUsados} de {cota.globalLimite} de todo mundo
                    {execucao.gravada ? ' (uma gravação não gasta cota)' : ''}
                </p>
            ) : (
                <p className="casca-vazio">{execucao.gravada ? 'Uma gravação não gasta cota.' : 'A cota aparece quando a partida termina.'}</p>
            )}
        </section>
    );
}

/** Reconhece uma execução de agente vinda do `exemplo` da resposta. */
export function ehExecucao(v: unknown): v is Execucao {
    return typeof v === 'object' && v !== null && Array.isArray((v as Execucao).passos) && !('instrucoes' in v);
}
