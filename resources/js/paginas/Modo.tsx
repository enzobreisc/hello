import { Head, router } from '@inertiajs/react';
import { useState } from 'react';

import Layout from '../componentes/Layout';
import { escolherModo } from '../fase/api';
import { MULTIPLICADOR_DO_MODO } from '../fase/modos';
import type { CartaoDeModo, ModoDeJogo } from '../tipos';

interface Props {
    modos: CartaoDeModo[];
    atual: ModoDeJogo;
    primeiraFase: number;
}

/**
 * A escolha do modo, logo depois da abertura e antes da fase 1. Três cartões, cada um com o que muda.
 * Dá para trocar de novo na tela da fase, entre uma tarefa e outra.
 */
export default function Modo({ modos, atual, primeiraFase }: Props) {
    const [escolhido, setEscolhido] = useState<ModoDeJogo>(atual);
    const [enviando, setEnviando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);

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
            <h1>Como você quer jogar?</h1>
            <p className="suave">Dá para trocar de modo depois, entre uma tarefa e outra. Não dá no meio de uma etapa que já começou.</p>
            <div className="cartoes-modo" role="radiogroup" aria-label="Modo de dificuldade">
                {modos.map((m) => (
                    <label key={m.id} className={`cartao-modo cartao-modo-${m.id}${escolhido === m.id ? ' escolhido' : ''}`}>
                        <input type="radio" name="modo" value={m.id} checked={escolhido === m.id} onChange={() => setEscolhido(m.id)} />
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
            {erro && (
                <p className="aviso-erro" role="alert">
                    {erro}
                </p>
            )}
            <button type="button" className="botao" onClick={() => void seguir()} disabled={enviando}>
                {enviando ? 'Guardando…' : `Começar no modo ${modos.find((m) => m.id === escolhido)?.nome ?? ''}`}
            </button>
        </Layout>
    );
}
