import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';

import { FLAGS, REGISTRADORES, Reprodutor, hex } from './reprodutor';
import type { Traco as TracoDoServidor } from './reprodutor';
import './apoio.css';

const NOMES_DAS_FLAGS: Record<string, string> = {
    CF: 'vai-um (carry): a conta passou do limite',
    PF: 'paridade: quantidade par de bits 1',
    AF: 'vai-um auxiliar (entre os 4 bits baixos)',
    ZF: 'zero: o resultado foi 0',
    SF: 'sinal: o resultado é negativo',
    OF: 'estouro com sinal',
};

const VELOCIDADES = [
    { id: '1', rotulo: 'Lento', ms: 900 },
    { id: '2', rotulo: 'Normal', ms: 400 },
    { id: '3', rotulo: 'Rápido', ms: 120 },
    { id: '4', rotulo: 'Voando', ms: 30 },
] as const;

const BYTES_POR_LINHA = 8;
const MAX_BYTES_MOSTRADOS = 128;

/** Janela da memória que vale mostrar: do primeiro ao último byte das variáveis (no máximo 128 bytes). */
export function janelaDeMemoria(traco: TracoDoServidor): { inicio: number; bytes: number } {
    const dados = Object.values(traco.simbolos?.dados ?? {});
    if (dados.length === 0) {
        return { inicio: 0, bytes: 32 };
    }
    const inicio = Math.min(...dados.map((d) => d.endereco));
    const fim = Math.max(...dados.map((d) => d.endereco + d.bytes));
    const alinhado = inicio - (inicio % BYTES_POR_LINHA);
    return { inicio: alinhado, bytes: Math.min(MAX_BYTES_MOSTRADOS, Math.ceil((fim - alinhado) / BYTES_POR_LINHA) * BYTES_POR_LINHA) };
}

/**
 * O passo a passo do Assembly: avançar, voltar, velocidade, registradores, flags, pilha, memória e saída.
 * Só reproduz o traço que o servidor mandou: nenhuma regra do 8086 mora aqui, e nada vai ao servidor.
 */
export default function Traco({ traco }: { traco: TracoDoServidor }) {
    const reprodutor = useRef<Reprodutor | null>(null);
    const [, redesenhar] = useReducer((n: number) => n + 1, 0);
    const [tocando, setTocando] = useState(false);
    const [velocidade, setVelocidade] = useState<string>('2');
    const programaRef = useRef<HTMLOListElement>(null);

    // Um reprodutor por traço: um envio novo começa do passo zero.
    const r = useMemo(() => {
        reprodutor.current = new Reprodutor(traco);
        return reprodutor.current;
    }, [traco]);
    useEffect(() => setTocando(false), [traco]);

    const mover = useCallback(
        (f: () => void) => {
            f();
            redesenhar();
        },
        [],
    );

    const avancar = useCallback(() => mover(() => void r.avancar()), [mover, r]);
    const voltar = useCallback(() => mover(() => void r.voltar()), [mover, r]);

    useEffect(() => {
        if (!tocando) return;
        const ms = VELOCIDADES.find((v) => v.id === velocidade)?.ms ?? 400;
        const id = window.setInterval(() => {
            if (!r.avancar()) {
                setTocando(false);
            }
            redesenhar();
        }, ms);
        return () => window.clearInterval(id);
    }, [tocando, velocidade, r]);

    const proxima = r.proxima;
    const noFim = r.passo >= r.total;
    useEffect(() => {
        programaRef.current?.querySelector('[aria-current="step"]')?.scrollIntoView?.({ block: 'nearest' });
    });

    if (traco.status === 'erro_de_montagem') {
        return (
            <div className="traco traco-erro" role="alert">
                <h3>Não montou</h3>
                <p>{traco.mensagem ?? traco.erro?.mensagem ?? 'O programa não pôde ser montado.'}</p>
                {traco.erro?.linha != null && <p className="suave">Linha {traco.erro.linha}.</p>}
            </div>
        );
    }

    const m = r.mudancas();
    const janela = janelaDeMemoria(traco);
    const linhasDeMemoria = Array.from({ length: janela.bytes / BYTES_POR_LINHA }, (_, i) => janela.inicio + i * BYTES_POR_LINHA);
    const dados = Object.entries(traco.simbolos?.dados ?? {});
    const instrucaoAtual = traco.instrucoes.find((i) => i.ip === (noFim ? r.atual?.ip : proxima?.ip));

    const teclado = (e: React.KeyboardEvent) => {
        if (e.target instanceof HTMLElement && ['INPUT', 'SELECT'].includes(e.target.tagName)) return;
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            avancar();
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            voltar();
        } else if (e.key === 'Home') {
            e.preventDefault();
            mover(() => r.irPara(0));
        } else if (e.key === 'End') {
            e.preventDefault();
            mover(() => r.irPara(r.total));
        }
    };

    return (
        <div className="traco" onKeyDown={teclado} role="region" aria-label="Passo a passo do programa" tabIndex={-1}>
            <div className="traco-controles" role="toolbar" aria-label="Controles do passo a passo">
                <button type="button" onClick={() => mover(() => r.irPara(0))} disabled={r.passo === 0} aria-label="Voltar ao início" title="Voltar ao início">
                    <span aria-hidden="true">⏮</span> <span className="traco-rotulo-botao">Início</span>
                </button>
                <button type="button" onClick={voltar} disabled={r.passo === 0} aria-label="Voltar um passo" aria-keyshortcuts="ArrowLeft" title="Voltar um passo (seta para a esquerda)">
                    <span aria-hidden="true">◀</span> <span className="traco-rotulo-botao">Voltar</span>
                </button>
                <button type="button" onClick={avancar} disabled={noFim} aria-label="Avançar um passo" aria-keyshortcuts="ArrowRight" title="Avançar um passo (seta para a direita)">
                    <span aria-hidden="true">▶</span> <span className="traco-rotulo-botao">Avançar</span>
                </button>
                <button type="button" onClick={() => setTocando((t) => !t)} disabled={noFim && !tocando} aria-pressed={tocando}>
                    {tocando ? 'Pausar' : 'Tocar'}
                </button>
                <label className="traco-velocidade">
                    Velocidade
                    <select value={velocidade} onChange={(e) => setVelocidade(e.target.value)}>
                        {VELOCIDADES.map((v) => (
                            <option key={v.id} value={v.id}>
                                {v.rotulo}
                            </option>
                        ))}
                    </select>
                </label>
                <span className="traco-contador" aria-live="polite">
                    passo {r.passo} de {r.total}
                </span>
            </div>
            <input
                type="range"
                className="traco-barra"
                min={0}
                max={r.total}
                value={r.passo}
                onChange={(e) => mover(() => r.irPara(Number(e.target.value)))}
                aria-label="Posição no programa"
                aria-valuetext={`passo ${r.passo} de ${r.total}`}
            />

            <p className="traco-agora" aria-live="polite">
                {r.total === 0
                    ? 'O programa não executou nenhuma instrução.'
                    : noFim
                      ? 'Fim da execução.'
                      : `Próxima instrução, linha ${proxima?.linha}: ${instrucaoAtual?.texto ?? ''}`}
            </p>

            {traco.status !== 'concluido' && noFim && (
                <p className="traco-aviso" role="alert">
                    {traco.mensagem ?? traco.erro?.mensagem ?? 'A execução parou antes do fim.'}
                    {traco.erro?.linha != null && ` (linha ${traco.erro.linha})`}
                </p>
            )}

            <div className="traco-grade">
                <section aria-label="Programa" className="traco-bloco traco-programa">
                    <h4>Programa</h4>
                    <ol ref={programaRef}>
                        {traco.instrucoes.map((i) => {
                            const ehProxima = !noFim && proxima?.ip === i.ip;
                            const ehUltima = r.atual?.ip === i.ip;
                            return (
                                <li key={i.ip} aria-current={ehProxima ? 'step' : undefined} className={ehProxima ? 'proxima' : ehUltima ? 'ultima' : undefined}>
                                    <span className="linha-numero">{i.linha}</span>
                                    <code>{i.texto}</code>
                                </li>
                            );
                        })}
                    </ol>
                </section>

                <section aria-label="Registradores" className="traco-bloco">
                    <h4>Registradores</h4>
                    <dl className="registradores">
                        {REGISTRADORES.map((nome) => (
                            <div key={nome} className={m.registradores.has(nome) ? 'mudou' : undefined}>
                                <dt>{nome}</dt>
                                <dd>
                                    {hex(r.registradores[nome] ?? 0)}
                                    <span className="dec" title="o mesmo valor em decimal">{r.registradores[nome] ?? 0}</span>
                                </dd>
                            </div>
                        ))}
                    </dl>
                    <h4>Flags</h4>
                    <ul className="flags">
                        {FLAGS.map((nome) => (
                            <li key={nome} className={`${m.flags.has(nome) ? 'mudou ' : ''}${r.flags[nome] ? 'ligada' : ''}`} title={`${nome}: ${NOMES_DAS_FLAGS[nome] ?? ''}`}>
                                {nome}
                                <span className="flag-valor">{r.flags[nome] ?? 0}</span>
                            </li>
                        ))}
                    </ul>
                    <p className="suave flags-legenda">
                        Flags são avisos de 0 ou 1 sobre a última conta. {FLAGS.map((nome) => `${nome} = ${NOMES_DAS_FLAGS[nome]}`).join('; ')}.
                    </p>
                </section>

                <section aria-label="Pilha" className="traco-bloco">
                    <h4>Pilha</h4>
                    {r.pilha.length === 0 ? (
                        <p className="suave">vazia</p>
                    ) : (
                        <ol className="pilha" reversed>
                            {[...r.pilha].reverse().map((p, k) => (
                                <li key={`${p.endereco}-${k}`}>
                                    <span className="pilha-endereco">{hex(p.endereco)}</span> <span>{hex(p.valor)}</span> <span className="dec">{p.valor}</span>
                                </li>
                            ))}
                        </ol>
                    )}
                </section>

                <section aria-label="Memória" className="traco-bloco traco-memoria">
                    <h4>Memória</h4>
                    <table>
                        <caption className="visualmente-oculto">Bytes da área de dados, {BYTES_POR_LINHA} por linha</caption>
                        <tbody>
                            {linhasDeMemoria.map((ini) => (
                                <tr key={ini}>
                                    <th scope="row">{hex(ini)}</th>
                                    {Array.from({ length: BYTES_POR_LINHA }, (_, k) => {
                                        const e = ini + k;
                                        return (
                                            <td key={e} className={m.memoria.has(e) ? 'mudou' : undefined}>
                                                {hex(r.memoria[e] ?? 0, 2)}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {dados.length > 0 && (
                        <p className="suave memoria-legenda">
                            {dados.map(([nome, d]) => `${nome} em ${hex(d.endereco)}`).join(' · ')}
                        </p>
                    )}
                </section>

                <section aria-label="Saída" className="traco-bloco traco-saida">
                    <h4>Saída</h4>
                    <pre aria-live="polite">{r.saida === '' ? '(nada impresso ainda)' : r.saida}</pre>
                </section>
            </div>
        </div>
    );
}
