import { useEffect, useState } from 'react';

import type { GuiaDaLinguagem as Guia, TermoDoGlossario } from '../tipos';
import { buscarGuia } from './api';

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
    const [guia, setGuia] = useState<Guia | null>(null);
    const [estado, setEstado] = useState<'ocioso' | 'carregando' | 'falhou'>('ocioso');
    // Sobe a cada "Tentar de novo": é o que faz a busca rodar outra vez.
    const [rodada, setRodada] = useState(0);

    useEffect(() => {
        setAberto(abertoPorPadrao);
        setGuia(null);
        setEstado('ocioso');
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
                    {guia.secoes.map((s) => (
                        <section key={s.titulo} aria-label={s.titulo}>
                            <h4>{s.titulo}</h4>
                            <ul className="guia-itens">
                                {s.itens.map((i, k) => (
                                    <li key={`${s.titulo}-${k}`}>
                                        <code>{i.codigo}</code>
                                        <span>{i.explicacao}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                    {glossario.length > 0 && (
                        <section aria-label="Glossário">
                            <h4>Glossário</h4>
                            <dl className="guia-glossario">
                                {glossario.map((t) => (
                                    <div key={t.termo}>
                                        <dt>{t.termo}</dt>
                                        <dd>{t.definicao}</dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    )}
                    {guia.armadilhas.length > 0 && (
                        <section aria-label="Armadilhas">
                            <h4>Armadilhas comuns</h4>
                            <ul>
                                {guia.armadilhas.map((a) => (
                                    <li key={a}>{a}</li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            )}
        </details>
    );
}
