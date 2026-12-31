import { useEffect, useRef, useState } from 'react';

import { cookie } from '../../fase/api';

/** O que `GET /passeio/{tarefa}` (JSON) devolve: só o conteúdo de docs/passeio, nunca solução, teste nem dica. */
export interface PasseioDoServidor {
    id: string;
    titulo: string;
    em_uma_frase: string;
    codigo: string;
    blocos: { linhas: [number, number]; titulo: string; explica: string }[];
    executar: { saida: string; o_que_mudou: string };
    glossario: { termo: string; definicao: string }[];
}

interface Resposta {
    passeio: PasseioDoServidor;
    posicao: { n: number; total: number };
}

type Carga = { estado: 'carregando' } | { estado: 'erro' } | { estado: 'pronto'; dados: Resposta };

/** Confere o formato antes de usar: o que não bater vira "erro", nunca um estado quebrado. Tudo vai como texto. */
function valido(r: unknown): r is Resposta {
    const p = (r as Resposta | null)?.passeio;
    return (
        !!p &&
        typeof p.codigo === 'string' &&
        typeof p.titulo === 'string' &&
        Array.isArray(p.blocos) &&
        p.blocos.length > 0 &&
        p.blocos.every((b) => Array.isArray(b.linhas) && typeof b.titulo === 'string' && typeof b.explica === 'string') &&
        typeof p.executar?.saida === 'string' &&
        typeof p.executar?.o_que_mudou === 'string' &&
        typeof (r as Resposta).posicao?.n === 'number'
    );
}

/**
 * O Passeio de uma tarefa dentro da cena: o Hello mostra o programa pronto, bloco a bloco, só para ler. Pedir o conteúdo
 * já marca a tarefa como `com_ajuda` no servidor (0 ponto, fora do ranking); nada aqui grava tentativa ou ponto. "Executar"
 * mostra a saída e guarda a leitura (`/concluir`), e o jogador volta à cena. Todo texto entra como texto, nunca como marcação.
 */
export default function PasseioGuiado({ tarefa, aoFechar, aoTentar }: { tarefa: string; aoFechar: () => void; aoTentar: () => void }) {
    const [carga, setCarga] = useState<Carga>({ estado: 'carregando' });
    const [indice, setIndice] = useState(0);
    const [executado, setExecutado] = useState(false);
    const [aviso, setAviso] = useState<string | null>(null);
    const resultado = useRef<HTMLDivElement>(null);
    const atual = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const cancelar = new AbortController();
        fetch(`/passeio/${encodeURIComponent(tarefa)}`, { credentials: 'same-origin', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }, signal: cancelar.signal })
            .then(async (r) => {
                if (!r.ok) throw new Error(String(r.status));
                const corpo: unknown = await r.json();
                if (!valido(corpo)) throw new Error('formato');
                setCarga({ estado: 'pronto', dados: corpo });
            })
            .catch(() => {
                if (!cancelar.signal.aborted) setCarga({ estado: 'erro' });
            });
        return () => cancelar.abort();
    }, [tarefa]);

    useEffect(() => {
        if (typeof atual.current?.scrollIntoView === 'function') atual.current.scrollIntoView({ block: 'nearest' });
    }, [indice, carga.estado]);

    useEffect(() => {
        if (executado) resultado.current?.focus();
    }, [executado]);

    if (carga.estado === 'carregando') return <p role="status">O Hello está pegando o programa…</p>;
    if (carga.estado === 'erro') {
        return (
            <>
                <p role="alert">O Hello não achou o programa agora. Você pode tentar de novo mais tarde ou voltar ao escritório.</p>
                <div className="esc-janela-acoes">
                    <button type="button" className="esc-botao" onClick={aoFechar}>
                        Voltar ao escritório
                    </button>
                </div>
            </>
        );
    }

    const { passeio, posicao } = carga.dados;
    const bloco = passeio.blocos[indice];
    const [de, ate] = bloco.linhas;
    const ultimo = indice === passeio.blocos.length - 1;
    const linhas = passeio.codigo.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');

    function executar() {
        setExecutado(true);
        void fetch(`/passeio/${encodeURIComponent(passeio.id)}/concluir`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-XSRF-TOKEN': cookie('XSRF-TOKEN') ?? '' },
            body: '{}',
        })
            .then((r) => {
                if (!r.ok) throw new Error(String(r.status));
            })
            .catch(() => setAviso('Não deu para guardar que você leu até o fim. Sem problema: o Passeio não vale ponto.'));
    }

    return (
        <div className="esc-passeio" data-passeio={passeio.id}>
            <p className="esc-passeio-selo">Só leitura · 0 ponto · fora do ranking · tarefa {posicao.n} de {posicao.total}</p>
            <h3 className="esc-passeio-titulo">{passeio.titulo}</h3>
            <p className="esc-passeio-frase">{passeio.em_uma_frase}</p>

            <pre className="esc-passeio-codigo" tabIndex={0} aria-label={`Código de ${passeio.titulo}, linhas ${de} a ${ate} em destaque`}>
                <code>
                    {linhas.map((texto, i) => {
                        const n = i + 1;
                        return (
                            <span key={n} ref={n === de ? atual : undefined} className="esc-passeio-linha" data-atual={n >= de && n <= ate ? 'sim' : undefined}>
                                <span className="esc-passeio-num" aria-hidden="true">
                                    {n}
                                </span>
                                {texto === '' ? ' ' : texto}
                            </span>
                        );
                    })}
                </code>
            </pre>

            <div className="esc-passeio-balao" aria-live="polite" aria-atomic="true">
                <small>
                    Hello · bloco {indice + 1} de {passeio.blocos.length} · linhas {de === ate ? de : `${de} a ${ate}`}
                </small>
                <b>{bloco.titulo}</b>
                <p>{bloco.explica}</p>
            </div>

            {executado ? (
                <div ref={resultado} tabIndex={-1} className="esc-passeio-resultado" role="region" aria-label="Resultado da execução">
                    <pre aria-label="Saída">{passeio.executar.saida}</pre>
                    <p>
                        <strong>O que mudou:</strong> {passeio.executar.o_que_mudou}
                    </p>
                    {aviso && <p role="alert">{aviso}</p>}
                </div>
            ) : null}

            <div className="esc-janela-acoes">
                {executado ? (
                    <>
                        <button type="button" className="esc-botao esc-botao-sec" onClick={aoTentar}>
                            Quero tentar eu mesmo
                        </button>
                        <button type="button" className="esc-botao" onClick={aoFechar}>
                            Voltar ao escritório
                        </button>
                    </>
                ) : (
                    <>
                        <button type="button" className="esc-botao esc-botao-sec" onClick={() => setIndice((i) => Math.max(0, i - 1))} disabled={indice === 0}>
                            Bloco anterior
                        </button>
                        {ultimo ? (
                            <button type="button" className="esc-botao" onClick={executar}>
                                Executar
                            </button>
                        ) : (
                            <button type="button" className="esc-botao" onClick={() => setIndice((i) => i + 1)}>
                                Próximo bloco
                            </button>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
