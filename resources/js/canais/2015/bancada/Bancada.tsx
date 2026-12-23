import { useCallback, useMemo, useState } from 'react';

import Canal2015 from '../Canal2015';
import { CONVERSAS_2015 } from '../exemplos';
import Notificacao2015 from '../Notificacao2015';

const params = new URLSearchParams(window.location.search);

/**
 * Bancada de desenvolvimento: a mesa de 2015 com as mensagens de docs/mensagens/js-*.json chegando uma a uma.
 * `?tarefa=js-3` escolhe a conversa, `?todas` traz todas já chegadas, `&abrir=<id>` abre uma, `?reduzir` tira o movimento.
 */
export default function Bancada() {
    const chaves = Object.keys(CONVERSAS_2015);
    const [chave, setChave] = useState(params.get('tarefa') && CONVERSAS_2015[params.get('tarefa')!] ? params.get('tarefa')! : chaves[0]);
    const base = CONVERSAS_2015[chave];
    const tudo = params.has('todas');
    const abrirInicial = params.get('abrir');

    const [chegadas, setChegadas] = useState(tudo ? base.length : 2);
    const [respostas, setRespostas] = useState<Record<string, string>>({});
    const [ativaId, setAtivaId] = useState<string | null>(abrirInicial);
    const [lidas, setLidas] = useState<Set<string>>(() => new Set(tudo ? [...base.slice(0, -2).map((m) => m.id), ...(abrirInicial ? [abrirInicial] : [])] : []));
    const [novaId, setNovaId] = useState<string | null>(tudo ? null : (base[1]?.id ?? null));
    const [aviso, setAviso] = useState<string | null>(tudo ? null : (base[0]?.id ?? null));
    const [reduzir, setReduzir] = useState(params.has('reduzir'));
    const [nome, setNome] = useState('Ana');
    const [recolhido, setRecolhido] = useState(false);

    const mensagens = useMemo(() => base.slice(0, chegadas), [base, chegadas]);

    const abrir = useCallback((id: string) => {
        setAtivaId(id);
        setLidas((l) => new Set(l).add(id));
        setAviso((a) => (a === id ? null : a));
    }, []);

    const responder = useCallback((mensagemId: string, respostaId: string) => {
        setRespostas((r) => (r[mensagemId] ? r : { ...r, [mensagemId]: respostaId }));
    }, []);

    const proxima = () => {
        if (chegadas >= base.length) return;
        const m = base[chegadas];
        setChegadas(chegadas + 1);
        setNovaId(m.id);
        setAviso(m.id);
    };

    const reiniciar = (k = chave) => {
        const b = CONVERSAS_2015[k];
        setChave(k);
        setChegadas(2);
        setRespostas({});
        setAtivaId(null);
        setLidas(new Set());
        setNovaId(b[1]?.id ?? null);
        setAviso(b[0]?.id ?? null);
    };

    const mensagemDoAviso = mensagens.find((m) => m.id === aviso) ?? null;

    return (
        <div className="bancada">
            <Canal2015
                key={chave}
                era={2015}
                mensagens={mensagens}
                ativaId={ativaId}
                lidas={lidas}
                novaId={novaId}
                nomeDoJogador={nome}
                respostas={respostas}
                reduzirMovimento={reduzir}
                onAbrir={abrir}
                onResponder={responder}
            />
            {mensagemDoAviso && (
                <div className="bancada-aviso">
                    <Notificacao2015 key={mensagemDoAviso.id} mensagem={mensagemDoAviso} reduzirMovimento={reduzir} onAbrir={abrir} onFechar={() => setAviso(null)} />
                </div>
            )}
            <div className="bancada-controles" aria-label="Controles da bancada">
                <button type="button" onClick={() => setRecolhido(!recolhido)} aria-expanded={!recolhido}>
                    {recolhido ? 'Bancada' : 'Recolher'}
                </button>
                {!recolhido && (
                    <>
                        <select value={chave} onChange={(e) => reiniciar(e.target.value)} aria-label="Conversa">
                            {chaves.map((k) => (
                                <option key={k}>{k}</option>
                            ))}
                        </select>
                        <button type="button" className="bancada-proxima" onClick={proxima} disabled={chegadas >= base.length}>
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
