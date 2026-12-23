import { useCallback, useMemo, useState } from "react";

import type { MensagemDeTarefa } from "../../tipos";
import Canal2000 from "../Canal2000";
import { MENSAGENS_EXEMPLO } from "../exemplos";
import Notificacao2000 from "../Notificacao2000";

// A bancada usa as conversas de docs/mensagens/php-*.json; sem elas, o exemplo dos testes.
const doDisco = import.meta.glob<{
    default: MensagemDeTarefa[] | { mensagens: MensagemDeTarefa[] };
}>("/docs/mensagens/php-*.json", {
    eager: true,
});

function conversas(): Record<string, MensagemDeTarefa[]> {
    const todas: Record<string, MensagemDeTarefa[]> = {};
    for (const [caminho, mod] of Object.entries(doDisco)) {
        const lista = Array.isArray(mod.default)
            ? mod.default
            : mod.default.mensagens;
        if (Array.isArray(lista) && lista.length)
            todas[caminho.replace(/^.*\//, "").replace(".json", "")] = lista;
    }
    if (Object.keys(todas).length === 0) todas["exemplo"] = MENSAGENS_EXEMPLO;
    return todas;
}

const params = new URLSearchParams(window.location.search);

/** Bancada de desenvolvimento: a mesa de 2000 com mensagens chegando uma a uma. */
export default function Bancada() {
    const todas = useMemo(conversas, []);
    const [chave, setChave] = useState(
        params.get("tarefa") ?? Object.keys(todas)[0],
    );
    const base = useMemo(
        () => todas[chave].filter((m) => m.de.id !== "voce"),
        [todas, chave],
    );
    const tudo = params.has("todas");

    const [chegadas, setChegadas] = useState(tudo ? base.length : 1);
    const [respostas, setRespostas] = useState<MensagemDeTarefa[]>(
        tudo ? todas[chave].filter((m) => m.de.id === "voce") : [],
    );
    const [ativaId, setAtivaId] = useState<string | null>(
        tudo ? (params.get("abrir") ?? base[0]?.id ?? null) : null,
    );
    const [lidas, setLidas] = useState<Set<string>>(
        () =>
            new Set(
                tudo
                    ? [
                          ...base.slice(0, -2).map((m) => m.id),
                          ...(params.get("abrir")
                              ? [params.get("abrir")!]
                              : []),
                      ]
                    : [],
            ),
    );
    const [novaId, setNovaId] = useState<string | null>(
        tudo ? null : (base[0]?.id ?? null),
    );
    const [aviso, setAviso] = useState<string | null>(
        tudo ? null : (base[0]?.id ?? null),
    );
    const [reduzir, setReduzir] = useState(params.has("reduzir"));
    const [nome, setNome] = useState("Ana");
    const [recolhido, setRecolhido] = useState(false);

    // As respostas do jogador entram logo depois da mensagem que responderam.
    const mensagens = useMemo(() => {
        const lista: MensagemDeTarefa[] = [];
        for (const m of base.slice(0, chegadas)) {
            lista.push(m);
            lista.push(
                ...respostas.filter(
                    (r) =>
                        r.id.startsWith(`${m.id}:`) ||
                        (tudo &&
                            todas[chave].indexOf(r) ===
                                todas[chave].indexOf(m) + 1),
                ),
            );
        }
        return lista;
    }, [base, chegadas, respostas, tudo, todas, chave]);

    const abrir = useCallback((id: string) => {
        setAtivaId(id);
        setLidas((l) => new Set(l).add(id));
        setAviso((a) => (a === id ? null : a));
    }, []);

    const responder = useCallback(
        (mensagemId: string, respostaId: string) => {
            const m = base.find((x) => x.id === mensagemId);
            const r = m?.respostas?.find((x) => x.id === respostaId);
            if (!m || !r) return;
            const hora = new Date().toTimeString().slice(0, 5);
            setRespostas((rs) => [
                ...rs,
                {
                    id: `${m.id}:${r.id}`,
                    tarefa: m.tarefa,
                    etapa: m.etapa,
                    tipo: "resposta",
                    canal: m.canal,
                    de: { id: "voce", nome },
                    corpo: r.texto,
                    hora,
                },
            ]);
        },
        [base, nome],
    );

    const proxima = () => {
        if (chegadas >= base.length) return;
        const m = base[chegadas];
        setChegadas(chegadas + 1);
        setNovaId(m.id);
        setAviso(m.id);
    };

    const reiniciar = () => {
        setChegadas(1);
        setRespostas([]);
        setAtivaId(null);
        setLidas(new Set());
        setNovaId(base[0]?.id ?? null);
        setAviso(base[0]?.id ?? null);
    };

    const mensagemDoAviso = mensagens.find((m) => m.id === aviso) ?? null;

    return (
        <div className="bancada">
            <Canal2000
                era={2000}
                mensagens={mensagens}
                ativaId={ativaId}
                lidas={lidas}
                novaId={novaId}
                nomeDoJogador={nome}
                reduzirMovimento={reduzir}
                onAbrir={abrir}
                onResponder={responder}
            />
            {mensagemDoAviso && (
                <div className="bancada-aviso">
                    <Notificacao2000
                        key={mensagemDoAviso.id}
                        mensagem={mensagemDoAviso}
                        reduzirMovimento={reduzir}
                        onAbrir={abrir}
                        onFechar={() => setAviso(null)}
                    />
                </div>
            )}
            <div
                className="bancada-controles"
                aria-label="Controles da bancada"
            >
                <button
                    type="button"
                    onClick={() => setRecolhido(!recolhido)}
                    aria-expanded={!recolhido}
                >
                    {recolhido ? "Bancada" : "Recolher"}
                </button>
                {!recolhido && (
                    <>
                        {Object.keys(todas).length > 1 && (
                            <select
                                value={chave}
                                onChange={(e) => {
                                    // Troca de conversa recomeça a bancada do zero.
                                    setChave(e.target.value);
                                    window.location.search = `?tarefa=${e.target.value}`;
                                }}
                                aria-label="Conversa"
                            >
                                {Object.keys(todas).map((k) => (
                                    <option key={k}>{k}</option>
                                ))}
                            </select>
                        )}
                        <button
                            type="button"
                            className="bancada-proxima"
                            onClick={proxima}
                            disabled={chegadas >= base.length}
                        >
                            Chegar a próxima ({chegadas}/{base.length})
                        </button>
                        <button type="button" onClick={reiniciar}>
                            Recomeçar
                        </button>
                        <label>
                            <input
                                type="checkbox"
                                checked={reduzir}
                                onChange={(e) => setReduzir(e.target.checked)}
                            />{" "}
                            Menos movimento
                        </label>
                        <label>
                            Nome{" "}
                            <input
                                type="text"
                                value={nome}
                                onChange={(e) => setNome(e.target.value)}
                            />
                        </label>
                    </>
                )}
            </div>
        </div>
    );
}
