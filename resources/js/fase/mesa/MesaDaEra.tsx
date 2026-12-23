import './mesa.css';

import { Suspense, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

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
            <button type="button" className="mesa-nome" onClick={() => { setTexto(nome); setEditando(true); }}>
                <span className="mesa-nome-rotulo">você é</span> {nome} <span aria-hidden="true">✎</span>
                <span className="visualmente-oculto">: editar o seu nome nas mensagens</span>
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
export default function MesaDaEra({ mesa, saindo = false }: { mesa: EstadoDaMesa; saindo?: boolean }) {
    const reduzir = useReduzirMovimento();
    const { Canal, fundo } = canalDaEra(mesa.era);
    const raiz = useRef<HTMLDivElement>(null);

    useEffect(() => {
        raiz.current?.focus();
    }, []);

    const emChegada = mesa.visao.tipo === 'chegada';
    const rotulo = !emChegada ? 'Ir para o código' : mesa.eUltimoGrupo ? 'Ir para a tarefa' : 'Seguir';

    return (
        <div
            ref={raiz}
            className={saindo ? 'mesa mesa-saindo' : 'mesa'}
            data-movimento={reduzir ? 'fade' : 'cheio'}
            style={{ '--mesa-fundo': fundo } as CSSProperties}
            inert={saindo}
            role="dialog"
            aria-modal="true"
            aria-label={`Mesa do dev, ${mesa.era}`}
            tabIndex={-1}
            onKeyDown={(e) => {
                if (e.key === 'Escape' && !e.defaultPrevented && !saindo) mesa.seguir();
            }}
        >
            <div className="mesa-canal" key={`${mesa.visao.tipo}-${mesa.era}-${mesa.visao.tipo === 'chegada' ? mesa.visao.i : 0}`}>
                <Suspense fallback={<div className="mesa-espera" aria-busy="true" aria-label="Arrumando a mesa" />}>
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
                </Suspense>
            </div>
            <div className="mesa-controles">
                <NomeDoJogador nome={mesa.nome} onSalvar={mesa.salvarNome} />
                <button type="button" className="mesa-seguir" onClick={() => !saindo && mesa.seguir()}>
                    {rotulo} <span aria-hidden="true">▸</span>
                </button>
            </div>
        </div>
    );
}
