/**
 * Bancada de dev do canal de 2005. Não entra no build do jogo (app.tsx não importa).
 * Abrir com o Vite rodando: /resources/js/canais/2005/dev/index.html
 *
 * Faz o papel da fase: guarda lidas e a mensagem aberta, solta as mensagens uma a uma ("Chegar próxima") e,
 * se "Eco do jogo" estiver ligado, devolve a resposta escolhida como mensagem do jogador.
 * Usa docs/mensagens/*.json quando existirem; senão, as conversas de ../fixtures.ts.
 * Parâmetros de URL: conversa (sql-1...), n (quantas já chegaram), reduzir=1, so=1 (sem o painel).
 */
import { StrictMode, useMemo, useState, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';

import '../../../tema/fontes.css';
import type { MensagemDeTarefa } from '../../tipos';
import Canal2005 from '../Canal2005';
import { CONVERSAS } from '../fixtures';
import { programaDe } from '../conversa';

const doDisco = import.meta.glob<unknown>('../../../../../docs/mensagens/*.json', { eager: true, import: 'default' });

function conversasDisponiveis(): Record<string, MensagemDeTarefa[]> {
    const todas: Record<string, MensagemDeTarefa[]> = { ...CONVERSAS };
    for (const [caminho, dado] of Object.entries(doDisco)) {
        const nome = caminho.split('/').pop()!.replace('.json', '');
        const lista = Array.isArray(dado) ? dado : (dado as { mensagens?: unknown }).mensagens;
        if (Array.isArray(lista)) {
            todas[`${nome} (docs)`] = lista as MensagemDeTarefa[];
        }
    }
    return todas;
}

const parametros = new URLSearchParams(location.search);

function Bancada() {
    const conversas = useMemo(conversasDisponiveis, []);
    const [qual, setQual] = useState(parametros.get('conversa') ?? 'sql-1');
    const base = conversas[qual] ?? CONVERSAS['sql-1'];
    const [n, setN] = useState(() => Number(parametros.get('n') ?? 1));
    const [extras, setExtras] = useState<MensagemDeTarefa[]>([]);
    const [lidas, setLidas] = useState<Set<string>>(new Set());
    const [ativaId, setAtivaId] = useState<string | null>(null);
    const [novaId, setNovaId] = useState<string | null>(null);
    const [reduzir, setReduzir] = useState(parametros.get('reduzir') === '1');
    const [eco, setEco] = useState(true);
    const [comRespostas, setComRespostas] = useState(true);
    const [nome, setNome] = useState('Ana');
    const [chave, setChave] = useState(0);
    const so = parametros.get('so') === '1';

    // As que já "chegaram", mais as respostas do jogador devolvidas pelo eco, cada uma logo depois da original.
    const mensagens = useMemo(() => {
        const chegaram = base.slice(0, n);
        const saida: MensagemDeTarefa[] = [];
        for (const m of chegaram) {
            saida.push(m);
            saida.push(...extras.filter((e) => e.id.startsWith(`${m.id}~`)));
        }
        return saida;
    }, [base, n, extras]);

    const recomecar = (nova = qual) => {
        setQual(nova);
        setN(1);
        setExtras([]);
        setLidas(new Set());
        setAtivaId(null);
        setNovaId(null);
        setChave((k) => k + 1);
    };

    const chegar = () => {
        if (n >= base.length) {
            return;
        }
        setNovaId(base[n].id);
        setN(n + 1);
    };

    return (
        <div style={{ position: 'fixed', inset: 0 }}>
            <Canal2005
                key={chave}
                era={2005}
                mensagens={mensagens}
                ativaId={ativaId}
                lidas={lidas}
                novaId={novaId}
                nomeDoJogador={nome}
                reduzirMovimento={reduzir}
                onAbrir={(id) => {
                    setAtivaId(id);
                    setLidas((l) => new Set(l).add(id));
                }}
                onResponder={
                    comRespostas
                        ? (mensagemId, respostaId) => {
                              const m = base.find((x) => x.id === mensagemId);
                              const r = m?.respostas?.find((x) => x.id === respostaId);
                              if (!eco || !m || !r) {
                                  return;
                              }
                              setExtras((e) => [
                                  ...e,
                                  {
                                      id: `${m.id}~${r.id}`,
                                      tarefa: m.tarefa,
                                      etapa: m.etapa,
                                      tipo: 'resposta',
                                      canal: m.canal,
                                      de: { id: 'voce', nome },
                                      assunto: programaDe(m) === 'correio' ? `RE: ${m.assunto ?? ''}` : undefined,
                                      corpo: r.texto,
                                      hora: m.hora,
                                  },
                              ]);
                          }
                        : undefined
                }
            />
            {!so && (
                <details open style={painel}>
                    <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Bancada 2005</summary>
                    <label style={linha}>
                        Conversa{' '}
                        <select value={qual} onChange={(e) => recomecar(e.target.value)}>
                            {Object.keys(conversas).map((k) => (
                                <option key={k}>{k}</option>
                            ))}
                        </select>
                    </label>
                    <div style={linha}>
                        <button type="button" onClick={chegar} disabled={n >= base.length}>
                            Chegar próxima ({n}/{base.length})
                        </button>
                        <button type="button" onClick={() => { setN(base.length); setNovaId(null); }}>
                            Todas
                        </button>
                        <button type="button" onClick={() => recomecar()}>
                            Recomeçar
                        </button>
                    </div>
                    <label style={linha}>
                        <input type="checkbox" checked={reduzir} onChange={(e) => setReduzir(e.target.checked)} /> Reduzir movimento
                    </label>
                    <label style={linha}>
                        <input type="checkbox" checked={comRespostas} onChange={(e) => setComRespostas(e.target.checked)} /> Com onResponder
                    </label>
                    <label style={linha}>
                        <input type="checkbox" checked={eco} onChange={(e) => setEco(e.target.checked)} /> Eco do jogo (resposta vira mensagem)
                    </label>
                    <label style={linha}>
                        Nome <input value={nome} onChange={(e) => setNome(e.target.value)} size={10} />
                    </label>
                    <div style={{ ...linha, opacity: 0.7 }}>ativa: {ativaId ?? '—'} · lidas: {lidas.size}</div>
                </details>
            )}
        </div>
    );
}

const painel: CSSProperties = {
    position: 'fixed',
    top: 8,
    left: 8,
    zIndex: 100,
    padding: '8px 12px',
    background: '#101218ee',
    color: '#F2F0E8',
    font: '13px "IBM Plex Mono", monospace',
    border: '1px solid #343846',
    borderRadius: 6,
    maxWidth: 300,
};
const linha: CSSProperties = { display: 'flex', gap: 6, alignItems: 'center', marginTop: 6, flexWrap: 'wrap' };

createRoot(document.getElementById('raiz')!).render(
    <StrictMode>
        <Bancada />
    </StrictMode>,
);
