import './mesa.css';

import { useEffect, useRef, useState } from 'react';

import { canalDaEra } from '../../canais/registro';
import type { EraDoCanal } from '../../canais/tipos';
import { useReduzirMovimento } from '../../tema/useReduzirMovimento';
import type { EstadoDaMesa } from './useMesa';

/** O nome do jogador, editável no canto: aparece nas mensagens no lugar de {jogador}. */
function NomeDoJogador({ nome, onSalvar }: { nome: string; onSalvar(n: string): void }) {
    const [editando, setEditando] = useState(false);
    const [texto, setTexto] = useState(nome);
    const campo = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (editando) campo.current?.select();
    }, [editando]);

    if (!editando) {
        return (
            <button type="button" className="mesa-nome" onClick={() => { setTexto(nome); setEditando(true); }} aria-label={`Seu nome nas mensagens: ${nome}. Editar`}>
                <span className="mesa-nome-rotulo">você é</span> {nome} <span aria-hidden="true">✎</span>
            </button>
        );
    }

    const salvar = () => {
        onSalvar(texto);
        setEditando(false);
    };

    return (
        <form className="mesa-nome-form" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
            <label>
                <span className="mesa-nome-rotulo">seu nome</span>
                <input
                    ref={campo}
                    value={texto}
                    maxLength={40}
                    onChange={(e) => setTexto(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                            e.stopPropagation();
                            setEditando(false);
                        }
                    }}
                    autoComplete="off"
                />
            </label>
            <button type="submit">Salvar</button>
        </form>
    );
}

/**
 * A camada de chegada: a mesa da época em tela cheia, com o canal dela. É por aqui que a demanda, as cobranças e o
 * fechamento chegam. Os controles ficam num canto e são só dois: o nome e o botão que leva ao código.
 */
export default function MesaDaEra({ mesa }: { mesa: EstadoDaMesa }) {
    const reduzir = useReduzirMovimento();
    const { Canal } = canalDaEra(mesa.era);
    const raiz = useRef<HTMLDivElement>(null);

    useEffect(() => {
        raiz.current?.focus();
    }, []);

    const emChegada = mesa.visao.tipo === 'chegada';
    const rotulo = !emChegada ? 'Ir para o código' : mesa.eUltimoGrupo ? 'Ir para a tarefa' : 'Seguir';

    return (
        <div
            ref={raiz}
            className="mesa"
            role="dialog"
            aria-modal="true"
            aria-label={`Mesa do dev, ${mesa.era}`}
            tabIndex={-1}
            onKeyDown={(e) => {
                if (e.key === 'Escape' && !e.defaultPrevented) mesa.seguir();
            }}
        >
            <div className="mesa-canal" key={`${mesa.visao.tipo}-${mesa.era}-${mesa.visao.tipo === 'chegada' ? mesa.visao.i : 0}`}>
                <Canal
                    era={mesa.era as EraDoCanal}
                    mensagens={mesa.mensagens}
                    ativaId={mesa.ativaId}
                    lidas={mesa.lidas}
                    novaId={mesa.novaId}
                    nomeDoJogador={mesa.nome}
                    respostas={mesa.respostas}
                    reduzirMovimento={reduzir}
                    onAbrir={mesa.abrir}
                    onResponder={mesa.responder}
                />
            </div>
            <div className="mesa-controles">
                <NomeDoJogador nome={mesa.nome} onSalvar={mesa.salvarNome} />
                <button type="button" className="mesa-seguir" onClick={mesa.seguir}>
                    {rotulo} <span aria-hidden="true">▸</span>
                </button>
            </div>
        </div>
    );
}
