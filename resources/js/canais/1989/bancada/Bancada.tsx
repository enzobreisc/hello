import { useCallback, useMemo, useState } from 'react';

import type { MensagemDeTarefa } from '../../tipos';
import Canal1989 from '../Canal1989';
import Notificacao1989 from '../Notificacao1989';

// As conversas de verdade, de docs/mensagens/c-*.json.
const doDisco = import.meta.glob<MensagemDeTarefa[]>('/docs/mensagens/c-*.json', { eager: true, import: 'default' });

const TODAS: Record<string, MensagemDeTarefa[]> = Object.fromEntries(
    Object.entries(doDisco)
        .map(([caminho, lista]) => [caminho.replace(/^.*\//, '').replace('.json', ''), lista] as const)
        .sort(([a], [b]) => a.localeCompare(b)),
);

const params = new URLSearchParams(window.location.search);

/**
 * Bancada de desenvolvimento: a mesa de 1989 com as mensagens chegando uma a uma.
 * Parâmetros: `?tarefa=c-3`, `&todas` (tudo já chegou), `&chegadas=3` (a terceira acabou de chegar), `&abrir=<id>`, `&reduzir`.
 */
export default function Bancada() {
    const [chave, setChave] = useState(params.get('tarefa') && TODAS[params.get('tarefa')!] ? params.get('tarefa')! : Object.keys(TODAS)[0]);
    const base = TODAS[chave];
    const tudo = params.has('todas');
    const abrirInicial = params.get('abrir');
    const pedidas = Math.min(Math.max(Number(params.get('chegadas')) || 1, 1), base.length);
    const ultima = base[pedidas - 1];

    const [chegadas, setChegadas] = useState(tudo ? base.length : pedidas);
    // Como no jogo: o servidor guarda só mensagem => resposta escolhida, e o canal monta a resposta na conversa.
    const [respostas, setRespostas] = useState<Record<string, string>>({});
    const [ativaId, setAtivaId] = useState<string | null>(abrirInicial);
    const [lidas, setLidas] = useState<Set<string>>(
        () => new Set(tudo ? [...base.slice(0, -2).map((m) => m.id), ...(abrirInicial ? [abrirInicial] : [])] : base.slice(0, pedidas - 1).map((m) => m.id)),
    );
    const [novaId, setNovaId] = useState<string | null>(tudo ? (base.at(-1)?.id ?? null) : (ultima?.id ?? null));
    const [aviso, setAviso] = useState<string | null>(tudo ? null : (ultima?.id ?? null));
    const [reduzir, setReduzir] = useState(params.has('reduzir'));
    const [nome, setNome] = useState('Ana');
    const [recolhido, setRecolhido] = useState(false);

    const mensagens = useMemo(() => base.slice(0, chegadas), [base, chegadas]);

    const abrir = useCallback((id: string) => {
        setAtivaId(id);
        setLidas((l) => new Set(l).add(id));
        setAviso((a) => (a === id ? null : a));
    }, []);

    // A primeira resposta vale, como no servidor.
    const responder = useCallback((mensagemId: string, respostaId: string) => {
        setRespostas((rs) => (rs[mensagemId] ? rs : { ...rs, [mensagemId]: respostaId }));
    }, []);

    const reiniciar = (lista = base) => {
        setChegadas(1);
        setRespostas({});
        setAtivaId(null);
        setLidas(new Set());
        setNovaId(lista[0]?.id ?? null);
        setAviso(lista[0]?.id ?? null);
    };

    const proxima = () => {
        if (chegadas >= base.length) return;
        const m = base[chegadas];
        setChegadas(chegadas + 1);
        setNovaId(m.id);
        setAviso(m.id);
    };

    const mensagemDoAviso = mensagens.find((m) => m.id === aviso) ?? null;

    return (
        <div className="bancada">
            <Canal1989
                era={1989}
                mensagens={mensagens}
                ativaId={ativaId}
                lidas={lidas}
                novaId={novaId}
                nomeDoJogador={nome}
                reduzirMovimento={reduzir}
                respostas={respostas}
                onAbrir={abrir}
                onResponder={responder}
            />
            {mensagemDoAviso && (
                <div className="bancada-aviso">
                    <Notificacao1989
                        key={mensagemDoAviso.id}
                        mensagem={mensagemDoAviso}
                        nomeDoJogador={nome}
                        reduzirMovimento={reduzir}
                        onAbrir={abrir}
                        onFechar={() => setAviso(null)}
                    />
                </div>
            )}
            <div className="bancada-controles" aria-label="Controles da bancada">
                <button type="button" onClick={() => setRecolhido(!recolhido)} aria-expanded={!recolhido}>
                    {recolhido ? 'Bancada' : 'Recolher'}
                </button>
                {!recolhido && (
                    <>
                        <select
                            value={chave}
                            onChange={(e) => {
                                setChave(e.target.value);
                                reiniciar(TODAS[e.target.value]);
                            }}
                            aria-label="Conversa"
                        >
                            {Object.keys(TODAS).map((k) => (
                                <option key={k}>{k}</option>
                            ))}
                        </select>
                        <button type="button" onClick={proxima} disabled={chegadas >= base.length}>
                            Chegar a próxima ({chegadas}/{base.length})
                        </button>
                        <button type="button" onClick={() => reiniciar()}>
                            Recomeçar
                        </button>
                        <label>
                            <input type="checkbox" checked={reduzir} onChange={(e) => setReduzir(e.target.checked)} /> Menos movimento
                        </label>
                        <label>
                            Nome <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} />
                        </label>
                    </>
                )}
            </div>
        </div>
    );
}
