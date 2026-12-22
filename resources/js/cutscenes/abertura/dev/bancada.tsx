/**
 * Bancada de dev dos palcos da abertura e das viagens 1 e 2.
 * Abrir com o Vite rodando (npm run dev): /resources/js/cutscenes/abertura/dev/index.html
 * Percorre os nós reais de docs/dialogos/*.json e permite disparar efeitos à mão.
 * Não entra no build do jogo (não é importada por app.tsx).
 */
import { StrictMode, useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import { createRoot } from 'react-dom/client';

import aberturaJson from '../../../../../docs/dialogos/abertura.json?raw';
import viagem1Json from '../../../../../docs/dialogos/viagem1.json?raw';
import viagem2Json from '../../../../../docs/dialogos/viagem2.json?raw';
import BotaoSom from '../../comum/BotaoSom';
import type { CenaDoRoteiro, EfeitoDeNo, EventoDePalco, PalcoProps } from '../../palco';
import { palcoDaViagem1 } from '../../viagem1';
import { palcoDaViagem2 } from '../../viagem2';
import { depuracao } from '../../comum/depuracao';
import { palcoDaAbertura, EsperaDoServidor } from '../index';

interface No {
    id: string;
    cena: 'saida' | 'chegada' | 'cartoes';
    falante: string;
    emocao: string;
    texto: string;
    acao?: string;
    efeito?: EfeitoDeNo | EfeitoDeNo[];
}
interface Roteiro {
    id: string;
    de_ano: number;
    para_ano: number;
    personagens: Array<{ id: string; nome: string; cor: string }>;
    nos: No[];
}

const ROTEIROS: Record<string, Roteiro> = {
    abertura: JSON.parse(aberturaJson) as Roteiro,
    viagem1: JSON.parse(viagem1Json) as Roteiro,
    viagem2: JSON.parse(viagem2Json) as Roteiro,
};

const PALCOS: Record<string, ComponentType<PalcoProps>> = {
    abertura: palcoDaAbertura,
    viagem1: palcoDaViagem1,
    viagem2: palcoDaViagem2,
};

const EMOCOES = ['neutro', 'alegre', 'animado', 'curioso', 'preocupado', 'irritado', 'orgulhoso', 'nostalgico', 'surpreso', 'serio', 'brincalhao', 'cansado', 'envergonhado', 'triste', 'aliviado', 'pensativo', 'desconfiado', 'panico', 'empolgado', 'debochado', 'sincero', 'constrangido', 'sonolento'];

const efeitosDe = (n: No): EfeitoDeNo[] => (n.efeito ? (Array.isArray(n.efeito) ? n.efeito : [n.efeito]) : []);

const parametros = new URLSearchParams(location.search);

function Bancada() {
    const [roteiroId, setRoteiroId] = useState(parametros.get('palco') ?? 'abertura');
    const [cena, setCena] = useState<CenaDoRoteiro | 'espera'>((parametros.get('cena') as CenaDoRoteiro) ?? 'saida');
    const [indice, setIndice] = useState(() => {
        // ?no= aceita o índice (0, 1, ...) ou o id do nó (s12, c14, ...).
        const p = parametros.get('no') ?? '0';
        if (/^\d+$/.test(p)) return Number(p);
        const r = ROTEIROS[parametros.get('palco') ?? 'abertura'];
        const c = parametros.get('cena') ?? 'saida';
        return Math.max(0, r?.nos.filter((n) => n.cena === c).findIndex((n) => n.id === p) ?? 0);
    });
    const [reduzir, setReduzir] = useState(parametros.get('reduzir') === '1');
    const [manual, setManual] = useState<EventoDePalco | null>(null);
    const [replay, setReplay] = useState(0);
    const [log, setLog] = useState<string[]>([]);
    const [velocidade, setVelocidade] = useState(depuracao.velocidade);
    const [inicio, setInicio] = useState(Number(parametros.get('t') ?? 0));
    const [congelar, setCongelar] = useState(parametros.get('congelar') === '1');
    const [efTipo, setEfTipo] = useState<EfeitoDeNo['tipo']>('tremer');
    const [efValor, setEfValor] = useState('a mesa inteira');

    depuracao.velocidade = velocidade;
    depuracao.inicio = inicio;
    depuracao.congelar = congelar;

    const roteiro = ROTEIROS[roteiroId]!;
    const Palco = PALCOS[roteiroId]!;
    const nos = useMemo(() => (cena === 'ida' || cena === 'espera' ? [] : roteiro.nos.filter((n) => n.cena === cena)), [roteiro, cena]);
    const no = nos[Math.min(indice, nos.length - 1)];
    const nome = (id: string) => roteiro.personagens.find((p) => p.id === id)?.nome ?? id;

    const eventoDoNo: EventoDePalco | null =
        no && cena !== 'ida' && cena !== 'espera' ? { no: no.id, cena: cena, falante: no.falante, emocao: no.emocao, acao: no.acao ?? null, efeitos: efeitosDe(no) } : null;
    const evento = manual ?? eventoDoNo;

    const irPara = (i: number) => {
        setManual(null);
        setIndice(Math.max(0, Math.min(nos.length - 1, i)));
    };

    const disparar = (efeitos: EfeitoDeNo[], extra: Partial<EventoDePalco> = {}) => {
        const base = evento ?? { no: 'manual', cena: 'chegada' as const, falante: null, emocao: null, acao: null, efeitos: [] };
        setManual({ ...base, ...extra, no: `${base.no.split('#')[0]}#${Date.now()}`, efeitos });
    };

    return (
        <div className={`bancada${parametros.get('so') === '1' ? ' so' : ''}`}>
            <header>
                <strong>
                    hello<span style={{ color: '#FFB23E' }}>.*</span> · bancada de palcos
                </strong>
                <label>
                    Palco{' '}
                    <select
                        value={roteiroId}
                        onChange={(e) => {
                            setRoteiroId(e.target.value);
                            setIndice(0);
                            setManual(null);
                        }}
                    >
                        {Object.keys(ROTEIROS).map((k) => (
                            <option key={k} value={k}>
                                {k} ({ROTEIROS[k]!.de_ano} → {ROTEIROS[k]!.para_ano})
                            </option>
                        ))}
                    </select>
                </label>
                <div className="abas" role="tablist">
                    {(['saida', 'ida', 'chegada', 'cartoes', ...(roteiroId === 'abertura' ? ['espera'] : [])] as const).map((c) => (
                        <button
                            key={c}
                            role="tab"
                            aria-selected={cena === c}
                            onClick={() => {
                                setCena(c as CenaDoRoteiro);
                                setIndice(0);
                                setManual(null);
                                setReplay((v) => v + 1);
                            }}
                        >
                            {c}
                        </button>
                    ))}
                </div>
                <label>
                    <input type="checkbox" checked={reduzir} onChange={(e) => setReduzir(e.target.checked)} /> reduzir movimento
                </label>
                <BotaoSom className="" />
            </header>

            <main>
                <div className="palco-wrap">
                    {cena === 'espera' ? (
                        <EsperaDoServidor reduzirMovimento={reduzir} />
                    ) : (
                        <Palco
                            key={`${roteiroId}-${cena}-${replay}`}
                            cena={cena}
                            evento={cena === 'ida' ? null : evento}
                            reduzirMovimento={reduzir}
                            onIdaFim={() => setLog((l) => [`onIdaFim às ${new Date().toLocaleTimeString()}`, ...l].slice(0, 5))}
                        />
                    )}
                    {no && cena !== 'ida' && (
                        <div className="fala">
                            <div className="quem">
                                {no.falante === 'narracao' ? 'Narração' : no.falante === 'voce' ? 'Você' : nome(no.falante)} · <em>{evento?.emocao}</em>
                            </div>
                            <div>{no.texto}</div>
                            {no.acao && <div className="acao">({no.acao})</div>}
                        </div>
                    )}
                </div>

                <aside>
                    {cena === 'ida' ? (
                        <section>
                            <h2>Ida</h2>
                            <button onClick={() => setReplay((v) => v + 1)}>Rever do início</button>
                            <label>
                                Velocidade{' '}
                                <select value={velocidade} onChange={(e) => setVelocidade(Number(e.target.value))}>
                                    {[0.25, 0.5, 1, 2, 4].map((v) => (
                                        <option key={v} value={v}>
                                            {v}×
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label>
                                Começar em (s){' '}
                                <input type="number" min={0} max={40} step={0.5} value={inicio} onChange={(e) => setInicio(Number(e.target.value))} />
                            </label>
                            <label>
                                <input type="checkbox" checked={congelar} onChange={(e) => setCongelar(e.target.checked)} /> congelar
                            </label>
                            <ul>
                                {log.map((l, i) => (
                                    <li key={i}>{l}</li>
                                ))}
                            </ul>
                        </section>
                    ) : cena === 'espera' ? null : (
                        <>
                            <section>
                                <h2>
                                    Nó {no?.id} ({indice + 1}/{nos.length})
                                </h2>
                                <div className="linha">
                                    <button onClick={() => irPara(indice - 1)}>← anterior</button>
                                    <button onClick={() => irPara(indice + 1)}>próximo →</button>
                                </div>
                                <ol className="nos">
                                    {nos.map((n, i) => (
                                        <li key={n.id}>
                                            <button className={i === indice ? 'atual' : ''} onClick={() => irPara(i)}>
                                                <b>{n.id}</b> {n.falante}
                                                {efeitosDe(n).length > 0 && <span className="ef"> ✶ {efeitosDe(n).map((e) => e.tipo).join(', ')}</span>}
                                            </button>
                                        </li>
                                    ))}
                                </ol>
                            </section>
                            <section>
                                <h2>Simular</h2>
                                <label>
                                    Falante{' '}
                                    <select value={evento?.falante ?? ''} onChange={(e) => disparar([], { falante: e.target.value })}>
                                        {['narracao', 'voce', ...roteiro.personagens.map((p) => p.id)].map((f) => (
                                            <option key={f}>{f}</option>
                                        ))}
                                    </select>
                                </label>
                                <label>
                                    Emoção{' '}
                                    <select value={evento?.emocao ?? ''} onChange={(e) => disparar([], { emocao: e.target.value })}>
                                        {EMOCOES.map((f) => (
                                            <option key={f}>{f}</option>
                                        ))}
                                    </select>
                                </label>
                                <label>
                                    Efeito{' '}
                                    <select value={efTipo} onChange={(e) => setEfTipo(e.target.value as EfeitoDeNo['tipo'])}>
                                        {['tremer', 'zoom', 'camera', 'piscar', 'interjeicao', 'objeto', 'tela', 'som', 'pausa'].map((f) => (
                                            <option key={f}>{f}</option>
                                        ))}
                                    </select>
                                </label>
                                <input value={efValor} onChange={(e) => setEfValor(e.target.value)} aria-label="valor do efeito" />
                                <button onClick={() => disparar([{ tipo: efTipo, valor: efValor }])}>Disparar efeito</button>
                            </section>
                        </>
                    )}
                </aside>
            </main>
        </div>
    );
}

const css = `
.bancada.so header,.bancada.so aside,.bancada.so .fala{display:none}
.bancada.so main{display:block;padding:0}
body{margin:0;background:#101218;color:#F2F0E8;font:15px 'Space Grotesk',system-ui,sans-serif}
.bancada header{display:flex;gap:16px;align-items:center;flex-wrap:wrap;padding:10px 16px;border-bottom:1px solid #343846}
.bancada main{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;padding:16px}
.bancada select,.bancada input,.bancada button{font:inherit;background:#1C1F28;color:#F2F0E8;border:1px solid #343846;border-radius:4px;min-height:32px;padding:2px 8px}
.bancada button{cursor:pointer}
.abas button[aria-selected=true]{background:#FFB23E;color:#101218;border-color:#FFB23E}
.palco-wrap{display:flex;flex-direction:column;gap:8px}
.fala{background:#07090D;border:1px solid #343846;border-radius:8px;padding:10px 14px;line-height:1.45}
.fala .quem{color:#FFB23E;font-weight:700}.fala .acao{color:#B9BCC8;font-style:italic}
aside section{display:flex;flex-direction:column;gap:8px;margin-bottom:18px}
aside h2{font-size:15px;margin:0;color:#B9BCC8}
.linha{display:flex;gap:8px}
.nos{list-style:none;margin:0;padding:0;max-height:46vh;overflow:auto;border:1px solid #343846;border-radius:4px}
.nos button{width:100%;text-align:left;border:0;border-radius:0;background:transparent;font-size:13px}
.nos button.atual{background:#343846}
.nos .ef{color:#5CFF8F}
`;
const estilo = document.createElement('style');
estilo.textContent = css;
document.head.appendChild(estilo);

createRoot(document.getElementById('raiz')!).render(
    <StrictMode>
        <Bancada />
    </StrictMode>,
);
