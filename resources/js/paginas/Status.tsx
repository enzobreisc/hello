import { Head, Link } from "@inertiajs/react";

import Layout from "../componentes/Layout";
import "./status.css";

export interface FaseStatus {
    numero: number;
    ano: number;
    nome: string;
    correcoes: number;
    mediana_ms: number | null;
    p95_ms: number | null;
    falhas: number;
}

export interface FaseDoEscritorio {
    numero: number;
    ano: number;
    /** null quando há poucos jogadores na época: o servidor não solta contagem pequena. */
    visitas: number | null;
    jogadores: number | null;
}

export interface ServicoStatus {
    nome: string;
    estado: "no_ar" | "fora";
}

export interface Props {
    janela_dias: number;
    gerado_em: string;
    correcao: { fases: FaseStatus[] } | null;
    /** ao_vivo: false quando o agente de IA não tem chave e a cota não é gasta. Sem o campo, a legenda não aparece. */
    ia: { usados: number; limite: number; ao_vivo?: boolean } | null;
    /** Só existe com o escritório ligado (HELLO_ESCRITORIO); sem ele a chave é nula e a seção não aparece. */
    escritorio?: { fases: FaseDoEscritorio[] } | null;
    servicos: ServicoStatus[];
}

const formatador = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** Tempo em ms até 999 e em segundos depois: "320 ms", "1,2 s". */
export function formatarTempo(ms: number | null): string {
    if (ms === null) {
        return "sem dados";
    }

    return ms < 1000
        ? `${formatador.format(ms)} ms`
        : `${formatador.format(ms / 1000)} s`;
}

/** Percentual da cota preenchido (0 a 100). Sem limite (0), a barra fica vazia. */
export function percentualDaCota(usados: number, limite: number): number {
    if (limite <= 0) {
        return 0;
    }

    return Math.min(100, Math.max(0, (usados / limite) * 100));
}

const ROTULO_ESTADO: Record<ServicoStatus["estado"], string> = {
    no_ar: "No ar",
    fora: "Fora do ar",
};

export default function Status({
    janela_dias,
    gerado_em,
    correcao,
    ia,
    escritorio = null,
    servicos,
}: Props) {
    const fases = correcao?.fases ?? [];
    const totalCorrecoes = fases.reduce((soma, f) => soma + f.correcoes, 0);
    const horaDoCalculo = new Date(gerado_em).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
    });

    return (
        <Layout>
            <Head title="Status" />
            <div className="status">
                <header className="status-cabeca">
                    <p className="status-eyebrow mono">
                        /status · leitura pública
                    </p>
                    <div className="status-titulo-linha">
                        <h1>Status</h1>
                        <div className="status-resumo">
                            <p className="suave">
                                Números do jogo, lidos do banco na hora. Nenhum
                                dado aqui identifica jogador, IP ou código
                                enviado.
                            </p>
                            <Link href="/spec" className="status-ver">
                                Ver por dentro
                            </Link>
                        </div>
                    </div>
                </header>

                <section
                    className="status-bloco"
                    aria-labelledby="status-servicos"
                >
                    <h2 id="status-servicos">Serviços</h2>
                    <ul className="servicos">
                        {servicos.map((s) => (
                            <li key={s.nome} className={`servico ${s.estado}`}>
                                <span className="bolinha" aria-hidden="true" />
                                <span className="servico-nome">{s.nome}</span>
                                <strong>{ROTULO_ESTADO[s.estado]}</strong>
                            </li>
                        ))}
                    </ul>
                </section>

                <section
                    className="status-bloco"
                    aria-labelledby="status-correcao"
                >
                    <h2 id="status-correcao">
                        Tempo de correção por fase · últimos {janela_dias} dias
                    </h2>
                    <p className="suave">
                        Mediana e p95 contam só as correções que terminaram
                        (aprovadas ou reprovadas). Falhas são correções que não
                        terminaram: erro na correção ou banco de correção fora
                        do ar.
                    </p>

                    {correcao === null ? (
                        <p className="vazio" role="status">
                            Não foi possível ler os números agora. Tente de novo
                            em instantes.
                        </p>
                    ) : (
                        <>
                            {totalCorrecoes === 0 && (
                                <p className="vazio" role="status">
                                    Nenhuma correção nesta janela ainda. Os
                                    números aparecem na primeira tarefa que o
                                    servidor corrigir; até lá, mediana e p95
                                    ficam em "sem dados".
                                </p>
                            )}
                            <div className="tabela-rolavel" role="region" aria-label="Tempo de correção e falhas por fase" tabIndex={0}>
                                <table className="tabela-status">
                                    <caption className="visualmente-oculto">
                                        Tempo de correção e falhas por fase
                                    </caption>
                                    <thead>
                                        <tr>
                                            <th scope="col">Fase</th>
                                            <th scope="col" className="num">
                                                Correções
                                            </th>
                                            <th scope="col" className="num">
                                                Mediana
                                            </th>
                                            <th scope="col" className="num">
                                                p95
                                            </th>
                                            <th scope="col" className="num">
                                                Falhas
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {fases.map((f) => (
                                            <tr key={f.numero}>
                                                <th scope="row">
                                                    <span className="ano">
                                                        {f.ano}
                                                    </span>{" "}
                                                    {f.nome}
                                                </th>
                                                <td className="num">
                                                    {f.correcoes}
                                                </td>
                                                <td className="num">
                                                    {formatarTempo(
                                                        f.mediana_ms,
                                                    )}
                                                </td>
                                                <td className="num">
                                                    {formatarTempo(f.p95_ms)}
                                                </td>
                                                <td className="num">
                                                    {f.falhas}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </section>

                <section className="status-bloco" aria-labelledby="status-ia">
                    <h2 id="status-ia">Cota do agente de IA hoje</h2>
                    {ia === null ? (
                        <p className="vazio" role="status">
                            Não foi possível ler a cota agora.
                        </p>
                    ) : (
                        <>
                            <div className="cota-linha">
                                <p>
                                    <strong>
                                        {ia.usados} de {ia.limite}
                                    </strong>{" "}
                                    pedidos ao provedor. O dia vira à meia-noite
                                    UTC.
                                </p>
                                {/* Barra própria (não o <progress> nativo): com 0 pedidos ela fica vazia em todos os navegadores. */}
                                <div
                                    className="cota"
                                    role="progressbar"
                                    aria-label="Pedidos ao provedor de IA usados hoje"
                                    aria-valuemin={0}
                                    aria-valuemax={ia.limite}
                                    aria-valuenow={Math.min(ia.usados, ia.limite)}
                                    aria-valuetext={`${ia.usados} de ${ia.limite}`}
                                >
                                    <span
                                        className="cota-preenchido"
                                        style={{
                                            width: `${percentualDaCota(ia.usados, ia.limite)}%`,
                                        }}
                                    />
                                </div>
                            </div>
                            {ia.ao_vivo === false && (
                                <p className="cota-legenda suave">
                                    IA ao vivo desligada. A barra só anda com
                                    pedidos ao provedor.
                                </p>
                            )}
                        </>
                    )}
                </section>

                {escritorio !== null && (
                    <section
                        className="status-bloco"
                        aria-labelledby="status-escritorio"
                    >
                        <h2 id="status-escritorio">
                            Visitas ao escritório por época
                        </h2>
                        <p className="suave">
                            Soma das vezes que os objetos do escritório foram
                            visitados, desde o início, e quantos jogadores
                            diferentes visitaram. Épocas com poucos jogadores
                            ficam em "poucos dados": contagem pequena demais
                            quase aponta uma pessoa.
                        </p>
                        <div
                            className="tabela-rolavel"
                            role="region"
                            aria-label="Visitas ao escritório por época"
                            tabIndex={0}
                        >
                            <table className="tabela-status">
                                <caption className="visualmente-oculto">
                                    Visitas ao escritório por época
                                </caption>
                                <thead>
                                    <tr>
                                        <th scope="col">Época</th>
                                        <th scope="col" className="num">
                                            Visitas
                                        </th>
                                        <th scope="col" className="num">
                                            Jogadores
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {escritorio.fases.map((f) => (
                                        <tr key={f.numero}>
                                            <th scope="row">
                                                <span className="ano">
                                                    {f.ano}
                                                </span>
                                            </th>
                                            {f.visitas === null ? (
                                                <td className="num" colSpan={2}>
                                                    poucos dados
                                                </td>
                                            ) : (
                                                <>
                                                    <td className="num">
                                                        {f.visitas}
                                                    </td>
                                                    <td className="num">
                                                        {f.jogadores}
                                                    </td>
                                                </>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                )}

                <p className="suave status-rodape">
                    Atualizado às{" "}
                    <time dateTime={gerado_em}>{horaDoCalculo}</time>. Os
                    números ficam em cache por um minuto.
                </p>
            </div>
        </Layout>
    );
}
