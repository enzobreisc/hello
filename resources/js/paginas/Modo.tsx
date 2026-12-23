import { Head, router } from '@inertiajs/react';
import { useState } from 'react';

import Layout from '../componentes/Layout';
import { escolherModo } from '../fase/api';
import { MULTIPLICADOR_DO_MODO } from '../fase/modos';
import { corDaFase } from '../tema';
import type { CartaoDeModo, ModoDeJogo } from '../tipos';

interface Props {
    modos: CartaoDeModo[];
    atual: ModoDeJogo;
    primeiraFase: number;
}

const EXTENSAO_DA_FASE: Record<number, { ext: string; ano: number }> = {
    1: { ext: 'asm', ano: 1985 },
    2: { ext: 'c', ano: 1989 },
    3: { ext: 'php', ano: 2000 },
    4: { ext: 'sql', ano: 2005 },
    5: { ext: 'js', ano: 2015 },
    6: { ext: 'md', ano: 2026 },
};

/**
 * A escolha do modo, logo depois da abertura e antes da fase 1. Três cartões, cada um com o que muda.
 * Dá para trocar de novo na tela da fase, entre uma tarefa e outra.
 */
export default function Modo({ modos, atual, primeiraFase }: Props) {
    const [escolhido, setEscolhido] = useState<ModoDeJogo>(atual);
    const [enviando, setEnviando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);
    const ext = EXTENSAO_DA_FASE[primeiraFase];

    const seguir = async () => {
        setEnviando(true);
        setErro(null);
        try {
            await escolherModo(escolhido);
            router.visit(`/fase/${primeiraFase}`);
        } catch (e) {
            setErro(e instanceof Error ? e.message : 'Não foi possível guardar o modo.');
            setEnviando(false);
        }
    };

    return (
        <Layout>
            <Head title="Escolha o modo" />
            {/* O arquivo que vem a seguir: a mesma linha "hello.ext · ano" do início e das cenas. */}
            {ext && (
                <p className="modo-proximo mono">
                    a seguir: hello<span style={{ color: corDaFase[primeiraFase] }}>.{ext.ext}</span> <span className="suave">· {ext.ano}</span>
                </p>
            )}
            <fieldset className="modo-escolha">
                <legend>
                    <h1>Como você quer jogar?</h1>
                </legend>
                <p className="suave">Dá para trocar de modo depois, entre uma tarefa e outra. Não dá no meio de uma etapa que já começou.</p>
                <div className="cartoes-modo">
                {modos.map((m) => (
                    <label key={m.id} className={`cartao-modo cartao-modo-${m.id}${escolhido === m.id ? ' escolhido' : ''}`}>
                        <input type="radio" name="modo" value={m.id} checked={escolhido === m.id} onChange={() => setEscolhido(m.id)} />
                        {/* O estado também em texto, não só na cor do contorno. */}
                        <span className="cartao-modo-marca mono" aria-hidden="true">
                            {escolhido === m.id ? '(•) escolhido' : '( )'}
                        </span>
                        <span className="cartao-modo-nome">
                            {m.nome} <span className="suave">· pontos {MULTIPLICADOR_DO_MODO[m.id]}</span>
                        </span>
                        <span className="cartao-modo-para">{m.para_quem}</span>
                        <ul>
                            {m.muda.map((item) => (
                                <li key={item}>{item}</li>
                            ))}
                        </ul>
                    </label>
                ))}
                </div>
            </fieldset>
            {erro && (
                <p className="aviso-erro" role="alert">
                    {erro}
                </p>
            )}
            <button type="button" className="botao modo-seguir" onClick={() => void seguir()} disabled={enviando}>
                {enviando ? 'Guardando…' : `Começar no modo ${modos.find((m) => m.id === escolhido)?.nome ?? ''}`}
            </button>
        </Layout>
    );
}
