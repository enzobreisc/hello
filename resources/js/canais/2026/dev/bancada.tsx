/**
 * Bancada do canal de 2026. Abrir com o Vite rodando: /resources/js/canais/2026/dev/index.html
 * Parâmetros: ?conversa=md-5&n=3 (quantas já chegaram, ou "tudo"), &reduzir=1, &largura=1024, &nome=Ana
 * Não entra no build do jogo (app.tsx não importa nada daqui).
 */
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

import '../../../tema/fontes.css';
import Canal2026 from '../Canal2026';
import Notificacao from '../Notificacao';
import { CONVERSAS, ORIGEM_DAS_CONVERSAS } from './fixtures';
import './bancada.css';

const p = new URLSearchParams(location.search);
const NOMES = Object.keys(CONVERSAS).filter((n) => n === 'abertura' || n.startsWith('md'));

function Bancada() {
    const [conversa, setConversa] = useState(p.get('conversa') ?? (NOMES.includes('md-5') ? 'md-5' : NOMES[0]));
    const todas = CONVERSAS[conversa] ?? [];
    const [n, setN] = useState(() => (p.get('n') === 'tudo' ? todas.length : Number(p.get('n') ?? 1)));
    const [reduzir, setReduzir] = useState(p.get('reduzir') === '1');
    const [nome, setNome] = useState(p.get('nome') ?? 'Ana');
    const [largura, setLargura] = useState(p.get('largura') ?? 'tudo');
    const [ativaId, setAtivaId] = useState<string | null>(null);
    const [lidas, setLidas] = useState<Set<string>>(new Set());
    const [novaId, setNovaId] = useState<string | null>(null);
    const [aviso, setAviso] = useState<string | null>(null);
    const [registro, setRegistro] = useState<string[]>([]);

    const mensagens = todas.slice(0, n);

    useEffect(() => {
        setAtivaId(null);
        setLidas(new Set());
        setNovaId(null);
        setAviso(null);
    }, [conversa]);

    const anotar = (t: string) => setRegistro((r) => [t, ...r].slice(0, 6));

    const chegar = () => {
        if (n >= todas.length) return;
        const m = todas[n];
        setN(n + 1);
        setNovaId(m.id);
        setAviso(m.id);
        anotar(`chegou ${m.id} (${m.canal})`);
    };

    const abrir = (id: string) => {
        setAtivaId(id);
        setLidas((l) => new Set(l).add(id));
        anotar(`onAbrir ${id}`);
    };

    return (
        <div className="bancada">
            <header className="bancada-barra">
                <strong>canal 2026</strong>
                <label>
                    conversa
                    <select value={conversa} onChange={(e) => { setConversa(e.target.value); setN(1); }}>
                        {NOMES.map((c) => (
                            <option key={c}>{c}</option>
                        ))}
                    </select>
                </label>
                <span>
                    {n}/{todas.length}
                </span>
                <button type="button" onClick={chegar} disabled={n >= todas.length}>
                    Chegar a próxima
                </button>
                <button type="button" onClick={() => { setN(todas.length); setNovaId(null); }}>
                    Tudo
                </button>
                <button type="button" onClick={() => { setN(0); setNovaId(null); setLidas(new Set()); setAtivaId(null); }}>
                    Vazio
                </button>
                <button type="button" onClick={() => setLidas(new Set(mensagens.map((m) => m.id)))}>
                    Marcar lidas
                </button>
                <label>
                    <input type="checkbox" checked={reduzir} onChange={(e) => setReduzir(e.target.checked)} /> reduzir movimento
                </label>
                <label>
                    nome <input value={nome} onChange={(e) => setNome(e.target.value)} size={8} />
                </label>
                <label>
                    largura
                    <select value={largura} onChange={(e) => setLargura(e.target.value)}>
                        <option value="tudo">tudo</option>
                        <option value="1280">1280</option>
                        <option value="1024">1024</option>
                        <option value="390">390</option>
                    </select>
                </label>
                <span className="bancada-origem">{ORIGEM_DAS_CONVERSAS}</span>
                <span className="bancada-registro" aria-live="polite">
                    {registro[0] ?? ''}
                </span>
            </header>
            <main className="bancada-palco" style={largura === 'tudo' ? undefined : { width: `${largura}px` }}>
                <Canal2026
                    era={2026}
                    mensagens={mensagens}
                    ativaId={ativaId}
                    lidas={lidas}
                    novaId={novaId}
                    nomeDoJogador={nome}
                    reduzirMovimento={reduzir}
                    onAbrir={abrir}
                    onResponder={(m, r) => anotar(`onResponder ${m} → ${r}`)}
                />
            </main>
            <Notificacao mensagem={todas.find((m) => m.id === aviso) ?? null} nomeDoJogador={nome} reduzirMovimento={reduzir} onAbrir={abrir} onDispensar={() => setAviso(null)} />
        </div>
    );
}

createRoot(document.getElementById('raiz')!).render(
    <StrictMode>
        <Bancada />
    </StrictMode>,
);
