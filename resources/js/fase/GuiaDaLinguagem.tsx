import { useEffect, useId, useState } from 'react';
import type { ReactNode } from 'react';

import type { GuiaDaLinguagem as Guia, TermoDoGlossario } from '../tipos';
import { buscarGuia } from './api';
import './apoio.css';

interface Props {
    linguagem: string;
    tarefa: string;
    /** Fácil abre por padrão; Normal começa fechado. */
    abertoPorPadrao: boolean;
    /** Termos que o arquivo da tarefa explica (só no Fácil). */
    glossarioDaTarefa?: TermoDoGlossario[];
    /** Para os testes: troca a busca ao servidor. */
    buscar?: (linguagem: string, tarefa?: string) => Promise<Guia | null>;
}

/** O painel "Guia da linguagem": seções com código e explicação, glossário e armadilhas. No Difícil ele nem é montado. */
export default function GuiaDaLinguagem({ linguagem, tarefa, abertoPorPadrao, glossarioDaTarefa = [], buscar = buscarGuia }: Props) {
    const [aberto, setAberto] = useState(abertoPorPadrao);
    // Acordeão: uma seção aberta por vez (a primeira, no Fácil). O índice no topo abre qualquer uma.
    const [secaoAberta, setSecaoAberta] = useState<string | null>(null);
    const prefixo = useId();
    const [guia, setGuia] = useState<Guia | null>(null);
    const [estado, setEstado] = useState<'ocioso' | 'carregando' | 'falhou'>('ocioso');
    // Sobe a cada "Tentar de novo": é o que faz a busca rodar outra vez.
    const [rodada, setRodada] = useState(0);

    useEffect(() => {
        setAberto(abertoPorPadrao);
        setGuia(null);
        setEstado('ocioso');
        setSecaoAberta(null);
    }, [abertoPorPadrao, tarefa, linguagem]);

    useEffect(() => {
        if (!aberto || guia !== null) return;
        let vivo = true;
        setEstado('carregando');
        void buscar(linguagem, tarefa).then((g) => {
            if (!vivo) return;
            setGuia(g);
            setEstado(g === null ? 'falhou' : 'ocioso');
        });
        return () => {
            vivo = false;
        };
    }, [aberto, guia, buscar, linguagem, tarefa, rodada]);

    const glossario = [...glossarioDaTarefa, ...(guia?.glossario ?? [])].filter((t, i, a) => a.findIndex((x) => x.termo === t.termo) === i);

    const secoes: { id: string; titulo: string; corpo: ReactNode }[] = [];
    guia?.secoes.forEach((s, k) =>
        secoes.push({
            id: `s${k}`,
            titulo: s.titulo,
            corpo: (
                <ul className="guia-itens">
                    {s.itens.map((i, n) => (
                        <li key={`${s.titulo}-${n}`}>
                            <code>{i.codigo}</code>
                            <span>{i.explicacao}</span>
                        </li>
                    ))}
                </ul>
            ),
        }),
    );
    if (glossario.length > 0) {
        secoes.push({
            id: 'glossario',
            titulo: 'Glossário',
            corpo: (
                <dl className="guia-glossario">
                    {glossario.map((t) => (
                        <div key={t.termo}>
                            <dt>{t.termo}</dt>
                            <dd>{t.definicao}</dd>
                        </div>
                    ))}
                </dl>
            ),
        });
    }
    if (guia && guia.armadilhas.length > 0) {
        secoes.push({
            id: 'armadilhas',
            titulo: 'Armadilhas comuns',
            corpo: (
                <ul>
                    {guia.armadilhas.map((a) => (
                        <li key={a}>{a}</li>
                    ))}
                </ul>
            ),
        });
    }
    // Fácil abre a primeira seção; no Normal o guia abre só o índice.
    const atual = secaoAberta ?? (abertoPorPadrao ? (secoes[0]?.id ?? null) : null);
    const idDe = (id: string) => `${prefixo}-${id}`;
    const abrirSecao = (id: string) => {
        setSecaoAberta(atual === id ? '' : id);
    };
    const irPara = (id: string) => {
        setSecaoAberta(id);
        requestAnimationFrame(() => document.getElementById(`${idDe(id)}-cabecalho`)?.scrollIntoView?.({ block: 'nearest' }));
    };

    return (
        <details className="guia" open={aberto} onToggle={(e) => setAberto((e.currentTarget as HTMLDetailsElement).open)}>
            <summary>Guia da linguagem</summary>
            {estado === 'carregando' && (
                <p className="suave" role="status">
                    Abrindo o guia…
                </p>
            )}
            {estado === 'falhou' && (
                <p className="aviso aviso-info" role="status">
                    O guia não abriu agora.{' '}
                    <button type="button" className="aviso-acao" onClick={() => setRodada((r) => r + 1)}>
                        Tentar de novo
                    </button>
                </p>
            )}
            {guia && (
                <div className="guia-corpo">
                    <h3>{guia.titulo}</h3>
                    <nav className="guia-indice" aria-label="Índice do guia">
                        {secoes.map((sec) => (
                            <button key={sec.id} type="button" className="guia-indice-item" onClick={() => irPara(sec.id)}>
                                {sec.titulo}
                            </button>
                        ))}
                    </nav>
                    {secoes.map((sec) => {
                        const aberta = atual === sec.id;
                        return (
                            <section key={sec.id} className="guia-secao" aria-label={sec.titulo}>
                                <h4>
                                    <button type="button" id={`${idDe(sec.id)}-cabecalho`} className="guia-secao-botao" aria-expanded={aberta} aria-controls={idDe(sec.id)} onClick={() => abrirSecao(sec.id)}>
                                        <span aria-hidden="true">{aberta ? '▾' : '▸'}</span> {sec.titulo}
                                    </button>
                                </h4>
                                <div id={idDe(sec.id)} hidden={!aberta}>
                                    {sec.corpo}
                                </div>
                            </section>
                        );
                    })}
                </div>
            )}
        </details>
    );
}
