import './passeio.css';

import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

import { cookie } from '../fase/api';
import { configDaFase } from '../fase/epocas';
import { useReduzirMovimento } from '../tema';

export interface BlocoDoPasseio {
    linhas: [number, number];
    titulo: string;
    explica: string;
}

export interface ConteudoDoPasseio {
    id: string;
    titulo: string;
    em_uma_frase: string;
    codigo: string;
    blocos: BlocoDoPasseio[];
    executar: { saida: string; o_que_mudou: string };
    glossario: { termo: string; definicao: string }[];
}

/** Para onde o servidor manda depois de concluir uma tarefa. */
interface Destino {
    tipo: 'tarefa' | 'viagem' | 'final';
    destino: string;
}

interface Props {
    passeio: ConteudoDoPasseio;
    fase: { numero: number; ano: number; linguagem: string; arquivo: string };
    posicao: { n: number; total: number };
    anterior: string | null;
    concluido: boolean;
}

const ROTULO_DO_DESTINO: Record<Destino['tipo'], string> = {
    tarefa: 'Próxima tarefa',
    viagem: 'Viajar para a próxima época',
    final: 'Ver o final',
};

/** A trilha de leitura: o código já pronto, bloco a bloco, e o resultado de "Executar". Não digita nada, não pontua. */
export default function Passeio(props: Props) {
    // Uma tarefa nova começa do zero: o estado da anterior não passa.
    return <PasseioDaTarefa key={props.passeio.id} {...props} />;
}

function PasseioDaTarefa({ passeio, fase, posicao, anterior }: Props) {
    const config = configDaFase(fase.numero);
    const reduzirMovimento = useReduzirMovimento();
    const [indice, setIndice] = useState(0);
    const [executado, setExecutado] = useState(false);
    const [destino, setDestino] = useState<Destino | null>(null);
    const [erro, setErro] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);
    const resultado = useRef<HTMLDivElement>(null);
    const atual = useRef<HTMLSpanElement>(null);

    const linhas = passeio.codigo.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
    const bloco = passeio.blocos[indice];
    const [de, ate] = bloco.linhas;
    const ultimo = indice === passeio.blocos.length - 1;
    const epoca = config?.epoca ?? '2026';

    // O bloco atual sempre fica à vista no painel do código.
    useEffect(() => {
        if (typeof atual.current?.scrollIntoView === 'function') {
            atual.current.scrollIntoView({ block: 'nearest', behavior: reduzirMovimento ? 'auto' : 'smooth' });
        }
    }, [indice, reduzirMovimento]);

    // Ao executar, o foco vai para o resultado: quem usa teclado ou leitor de tela vai direto ao que mudou.
    useEffect(() => {
        if (executado) resultado.current?.focus();
    }, [executado]);

    async function concluir(): Promise<Destino | null> {
        setEnviando(true);
        setErro(null);
        try {
            const r = await fetch(`/passeio/${encodeURIComponent(passeio.id)}/concluir`, {
                method: 'POST',
                credentials: 'same-origin',
                headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-XSRF-TOKEN': cookie('XSRF-TOKEN') ?? '' },
                body: '{}',
            });
            if (!r.ok) throw new Error(String(r.status));
            const d = (await r.json()) as Destino;
            setDestino(d);
            return d;
        } catch {
            setErro('Não deu para guardar o seu lugar no Passeio. Confira a conexão e tente de novo.');
            return null;
        } finally {
            setEnviando(false);
        }
    }

    function executar() {
        setExecutado(true);
        void concluir();
    }

    async function seguir() {
        const d = destino ?? (await concluir());
        if (d) router.visit(d.destino);
    }

    return (
        <div className="fase passeio" data-epoca={epoca}>
            <Head title={`Passeio · ${passeio.titulo}`} />
            <header className="passeio-topo">
                <Link href="/" className="passeio-marca">
                    hello<span>.*</span>
                </Link>
                <div className="passeio-progresso">
                    <div
                        className="passeio-barra"
                        role="progressbar"
                        aria-label={`Tarefa ${posicao.n} de ${posicao.total}`}
                        aria-valuemin={1}
                        aria-valuemax={posicao.total}
                        aria-valuenow={posicao.n}
                        aria-valuetext={`Tarefa ${posicao.n} de ${posicao.total}, época ${fase.ano}`}
                    >
                        <span style={{ width: `${(posicao.n / posicao.total) * 100}%` }} />
                    </div>
                    <p>
                        tarefa {posicao.n} de {posicao.total} · {fase.ano}
                    </p>
                </div>
                <Link href="/modo" className="passeio-tentar">
                    Quero tentar eu mesmo
                </Link>
            </header>

            <main className="passeio-corpo">
                <section className="passeio-titulo" aria-labelledby="passeio-h1">
                    <p className="passeio-arquivo">
                        {config?.arquivo ?? fase.arquivo} · Passeio, só leitura
                    </p>
                    <h1 id="passeio-h1">{passeio.titulo}</h1>
                    <p>{passeio.em_uma_frase}</p>
                </section>

                <div className="passeio-grade">
                    <section className="passeio-codigo" aria-label="Código pronto">
                        <pre tabIndex={0} aria-label={`Código de ${passeio.titulo}, linhas ${de} a ${ate} em destaque`}>
                            <code>
                                {linhas.map((texto, i) => {
                                    const numero = i + 1;
                                    const emDestaque = numero >= de && numero <= ate;
                                    return (
                                        <span key={numero} ref={numero === de ? atual : undefined} className="passeio-linha" data-atual={emDestaque ? 'sim' : undefined}>
                                            <span className="passeio-num" aria-hidden="true">
                                                {numero}
                                            </span>
                                            <span className="passeio-texto">{texto === '' ? ' ' : texto}</span>
                                        </span>
                                    );
                                })}
                            </code>
                        </pre>
                    </section>

                    <section className="passeio-explica" aria-label="Explicação">
                        <p className="passeio-bloco-n">
                            Bloco {indice + 1} de {passeio.blocos.length} · linhas {de === ate ? de : `${de} a ${ate}`}
                        </p>
                        <div aria-live="polite" aria-atomic="true">
                            <h2>{bloco.titulo}</h2>
                            <p>{bloco.explica}</p>
                        </div>

                        <div className="passeio-acoes">
                            <button type="button" className="passeio-botao secundario" onClick={() => setIndice((i) => Math.max(0, i - 1))} disabled={indice === 0}>
                                Bloco anterior
                            </button>
                            {!ultimo && (
                                <button type="button" className="passeio-botao" onClick={() => setIndice((i) => i + 1)}>
                                    Próximo bloco
                                </button>
                            )}
                            {ultimo && !executado && (
                                <button type="button" className="passeio-botao" onClick={executar}>
                                    Executar
                                </button>
                            )}
                        </div>

                        {passeio.glossario.length > 0 && (
                            <details className="passeio-glossario">
                                <summary>Glossário ({passeio.glossario.length})</summary>
                                <dl>
                                    {passeio.glossario.map((g) => (
                                        <div key={g.termo}>
                                            <dt>{g.termo}</dt>
                                            <dd>{g.definicao}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </details>
                        )}
                    </section>
                </div>

                <div ref={resultado} tabIndex={-1} className="passeio-resultado" role="region" aria-label="Resultado da execução" aria-live="polite" hidden={!executado}>
                    {executado && (
                        <>
                            <pre className="passeio-terminal" tabIndex={0} aria-label="Saída">
                                {passeio.executar.saida}
                            </pre>
                            <p className="passeio-mudou">
                                <strong>O que mudou:</strong> {passeio.executar.o_que_mudou}
                            </p>
                            {erro && (
                                <p role="alert" className="passeio-erro">
                                    {erro}
                                </p>
                            )}
                            <div className="passeio-acoes">
                                <button type="button" className="passeio-botao" onClick={() => void seguir()} disabled={enviando}>
                                    {destino ? ROTULO_DO_DESTINO[destino.tipo] : 'Próxima tarefa'}
                                </button>
                            </div>
                        </>
                    )}
                </div>

                {anterior && (
                    <p className="passeio-volta">
                        <Link href={`/passeio/${anterior}`}>Voltar à tarefa anterior</Link>
                    </p>
                )}
            </main>
        </div>
    );
}
