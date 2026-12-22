/**
 * Página de dev para rever cada palco isolado (viagens 3, 4, 5, Final e as duas pontes) e simular
 * os eventos de nó do motor de diálogo. Não entra no jogo nem no build.
 */
import { StrictMode, useEffect, useMemo, useState, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';

import finalJson from '../../../../../docs/dialogos/final.json?raw';
import v3Json from '../../../../../docs/dialogos/viagem3.json?raw';
import v4Json from '../../../../../docs/dialogos/viagem4.json?raw';
import v5Json from '../../../../../docs/dialogos/viagem5.json?raw';
import pasJson from '../../../../../docs/dialogos/ponte_asm_sql.json?raw';
import psmJson from '../../../../../docs/dialogos/ponte_sql_md.json?raw';
import BotaoSom from '../../comum/BotaoSom';
import type { CenaDoRoteiro, EfeitoDeNo, EventoDePalco, PalcoProps } from '../../palco';
import { Palco as PalcoV3 } from '../../viagem3';
import { Palco as PalcoV4 } from '../../viagem4';
import { Palco as PalcoV5 } from '../../viagem5';
import { Palco as PalcoFinal } from '..';
import { Palco as PalcoPonteAsmSql } from '../../ponte_asm_sql';
import { Palco as PalcoPonteSqlMd } from '../../ponte_sql_md';
import { controleDev, useTempoDev } from '../../comum/ida';
import '../../../tema/fontes.css';

interface No {
    id: string;
    cena: Exclude<CenaDoRoteiro, 'ida'>;
    falante: string;
    emocao: string;
    texto: string;
    acao?: string;
    efeito?: EfeitoDeNo | EfeitoDeNo[];
}
interface Roteiro {
    nos: No[];
    personagens: { id: string; nome: string; cor: string }[];
}

const PALCOS: Record<string, { nome: string; Palco: ComponentType<PalcoProps>; roteiro: Roteiro; duracao: number }> = {
    viagem3: { nome: 'Viagem 3 · 2000 → 2005', Palco: PalcoV3, roteiro: JSON.parse(v3Json), duracao: 32 },
    viagem4: { nome: 'Viagem 4 · 2005 → 2015', Palco: PalcoV4, roteiro: JSON.parse(v4Json), duracao: 32 },
    viagem5: { nome: 'Viagem 5 · 2015 → 2026', Palco: PalcoV5, roteiro: JSON.parse(v5Json), duracao: 34 },
    final: { nome: 'Final · 2026', Palco: PalcoFinal, roteiro: JSON.parse(finalJson), duracao: 30 },
    ponte_asm_sql: { nome: 'Ponte 1 · 1985 → 2005', Palco: PalcoPonteAsmSql, roteiro: JSON.parse(pasJson), duracao: 30 },
    ponte_sql_md: { nome: 'Ponte 2 · 2005 → 2026', Palco: PalcoPonteSqlMd, roteiro: JSON.parse(psmJson), duracao: 32 },
};

const CENAS: CenaDoRoteiro[] = ['saida', 'ida', 'chegada', 'cartoes'];
const TIPOS: EfeitoDeNo['tipo'][] = ['tremer', 'zoom', 'piscar', 'camera', 'objeto', 'interjeicao', 'tela', 'pausa', 'som', 'musica'];
const EMOCOES = 'neutro alegre animado curioso preocupado irritado orgulhoso nostalgico surpreso serio brincalhao cansado envergonhado triste aliviado pensativo desconfiado panico empolgado debochado sincero constrangido sonolento'.split(' ');

function eventoDoNo(no: No): EventoDePalco {
    const efeitos = no.efeito ? (Array.isArray(no.efeito) ? no.efeito : [no.efeito]) : [];
    return { no: no.id, cena: no.cena, falante: no.falante, emocao: no.emocao, acao: no.acao ?? null, efeitos };
}

const params = new URLSearchParams(location.search);
/** ?so=1: só o palco, sem a barra lateral, para capturas (docs/cenas). */
const SO_O_PALCO = params.get('so') === '1';

function App() {
    const [palco, setPalco] = useState(params.get('palco') ?? 'viagem3');
    const [cena, setCena] = useState<CenaDoRoteiro>((params.get('cena') as CenaDoRoteiro) ?? 'saida');
    const [reduzir, setReduzir] = useState(params.get('reduzir') === '1');
    const [evento, setEvento] = useState<EventoDePalco | null>(null);
    const [execucao, setExecucao] = useState(0);
    const [idaFim, setIdaFim] = useState<string | null>(null);
    const [tipo, setTipo] = useState<EfeitoDeNo['tipo']>('tremer');
    const [valor, setValor] = useState('a sala');
    const [emocao, setEmocao] = useState('neutro');
    const [falante, setFalante] = useState('narracao');
    const tempo = useTempoDev();
    const info = PALCOS[palco];
    const nos = useMemo(() => (cena === 'ida' ? [] : info.roteiro.nos.filter((n) => n.cena === cena)), [info, cena]);
    const indice = evento ? nos.findIndex((n) => n.id === evento.no) : -1;

    useEffect(() => {
        const alvo = params.get('no');
        const no = alvo ? nos.find((n) => n.id === alvo) : nos[0];
        setEvento(no ? eventoDoNo(no) : null);
        // só na troca de palco/cena
    }, [nos]);

    useEffect(() => {
        const t = params.get('t');
        if (t !== null) controleDev.fixar(Number(t));
    }, []);

    useEffect(() => {
        const tecla = (e: KeyboardEvent) => {
            if ((e.target as HTMLElement).closest('input,select,textarea')) return;
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                const n = nos[Math.min(nos.length - 1, indice + 1)];
                if (n) setEvento(eventoDoNo(n));
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                const n = nos[Math.max(0, indice - 1)];
                if (n) setEvento(eventoDoNo(n));
            }
        };
        addEventListener('keydown', tecla);
        return () => removeEventListener('keydown', tecla);
    }, [nos, indice]);

    const Palco = info.Palco;
    const nomes = Object.fromEntries(info.roteiro.personagens.map((p) => [p.id, p]));

    return (
        <div style={{ display: 'grid', gridTemplateColumns: SO_O_PALCO ? 'minmax(0, 1fr)' : 'minmax(0, 1fr) 380px', gap: SO_O_PALCO ? 0 : 16, padding: SO_O_PALCO ? 0 : 16, color: '#F2F0E8', font: '15px "Space Grotesk", system-ui' }}>
            <div>
                <div id="palco" style={{ position: 'relative', width: '100%', aspectRatio: '1280 / 800', background: '#07090D', outline: SO_O_PALCO ? 'none' : '1px solid #343846' }}>
                    <Palco
                        key={`${palco}-${cena}-${execucao}`}
                        cena={cena}
                        evento={cena === 'ida' ? null : evento}
                        reduzirMovimento={reduzir}
                        onIdaFim={() => setIdaFim(new Date().toLocaleTimeString('pt-BR'))}
                    />
                </div>
                {!SO_O_PALCO && evento && cena !== 'ida' && (
                    <p style={{ margin: '10px 0 0', color: '#D5D2E2' }}>
                        <strong style={{ color: nomes[evento.falante ?? '']?.cor ?? '#B9BCC8' }}>{nomes[evento.falante ?? '']?.nome ?? evento.falante}</strong> ({evento.emocao}){' '}
                        {nos[indice]?.texto}
                        {evento.acao ? <em style={{ color: '#B9BCC8' }}> · {evento.acao}</em> : null}
                    </p>
                )}
            </div>
            {!SO_O_PALCO && (<aside style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 'calc(100vh - 32px)', overflow: 'auto' }}>
                <label>
                    Palco{' '}
                    <select value={palco} onChange={(e) => setPalco(e.target.value)}>
                        {Object.entries(PALCOS).map(([id, p]) => (
                            <option key={id} value={id}>
                                {p.nome}
                            </option>
                        ))}
                    </select>
                </label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {CENAS.map((c) => (
                        <button key={c} type="button" onClick={() => setCena(c)} style={{ fontWeight: c === cena ? 700 : 400, minHeight: 36 }}>
                            {c}
                        </button>
                    ))}
                </div>
                <label>
                    <input type="checkbox" checked={reduzir} onChange={(e) => setReduzir(e.target.checked)} /> reduzirMovimento
                </label>
                <BotaoSom className="" />
                {cena === 'ida' && (
                    <fieldset>
                        <legend>Ida</legend>
                        <button type="button" onClick={() => (controleDev.fixar(null), setIdaFim(null), setExecucao((n) => n + 1))}>
                            Rodar do início
                        </button>{' '}
                        <label>
                            <input type="checkbox" checked={tempo !== null} onChange={(e) => controleDev.fixar(e.target.checked ? 0 : null)} /> fixar tempo
                        </label>
                        <input
                            type="range"
                            min={0}
                            max={info.duracao}
                            step={0.1}
                            value={tempo ?? 0}
                            disabled={tempo === null}
                            onChange={(e) => controleDev.fixar(Number(e.target.value))}
                            style={{ width: '100%' }}
                        />
                        <div>t = {tempo === null ? 'rodando' : `${tempo.toFixed(1)} s`}</div>
                        <div>onIdaFim: {idaFim ?? 'ainda não'}</div>
                    </fieldset>
                )}
                {cena !== 'ida' && (
                    <>
                        <fieldset>
                            <legend>Efeito manual</legend>
                            <select value={tipo} onChange={(e) => setTipo(e.target.value as EfeitoDeNo['tipo'])}>
                                {TIPOS.map((t) => (
                                    <option key={t}>{t}</option>
                                ))}
                            </select>{' '}
                            <input value={valor} onChange={(e) => setValor(e.target.value)} style={{ width: 150 }} />
                            <div style={{ marginTop: 6 }}>
                                <select value={falante} onChange={(e) => setFalante(e.target.value)}>
                                    {['narracao', 'voce', ...info.roteiro.personagens.map((p) => p.id)].map((f) => (
                                        <option key={f}>{f}</option>
                                    ))}
                                </select>{' '}
                                <select value={emocao} onChange={(e) => setEmocao(e.target.value)}>
                                    {EMOCOES.map((m) => (
                                        <option key={m}>{m}</option>
                                    ))}
                                </select>{' '}
                                <button
                                    type="button"
                                    onClick={() =>
                                        setEvento({
                                            no: evento?.no ?? 'manual',
                                            cena: cena as Exclude<CenaDoRoteiro, 'ida'>,
                                            falante,
                                            emocao,
                                            acao: null,
                                            efeitos: valor ? [{ tipo, valor }] : [],
                                        })
                                    }
                                >
                                    Emitir
                                </button>
                            </div>
                        </fieldset>
                        <div style={{ color: '#B9BCC8' }}>Nós ({nos.length}) · setas ← → navegam</div>
                        <ol style={{ margin: 0, paddingLeft: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 2 }}>
                            {nos.map((n) => {
                                const ev = eventoDoNo(n);
                                return (
                                    <li key={n.id}>
                                        <button
                                            type="button"
                                            onClick={() => setEvento(ev)}
                                            style={{
                                                width: '100%',
                                                textAlign: 'left',
                                                padding: '4px 6px',
                                                background: evento?.no === n.id ? '#343846' : 'transparent',
                                                color: '#F2F0E8',
                                                border: '1px solid #343846',
                                                font: '13px "IBM Plex Mono", monospace',
                                            }}
                                        >
                                            {n.id} · {n.falante} · {n.emocao}
                                            {ev.efeitos.map((e) => (
                                                <span key={e.tipo + e.valor} style={{ color: '#FFB23E' }}>
                                                    {' '}
                                                    [{e.tipo}: {e.valor}]
                                                </span>
                                            ))}
                                        </button>
                                    </li>
                                );
                            })}
                        </ol>
                    </>
                )}
            </aside>)}
        </div>
    );
}

createRoot(document.getElementById('raiz')!).render(
    <StrictMode>
        <App />
    </StrictMode>,
);
