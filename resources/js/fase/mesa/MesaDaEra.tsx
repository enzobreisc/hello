import './mesa.css';

import { Suspense, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

import { canalDaEra } from '../../canais/registro';
import type { EraDoCanal } from '../../canais/tipos';
import { useReduzirMovimento } from '../../tema/useReduzirMovimento';
import { mesDaChegada, naoLidasDoRemetente, rotuloDeNovas, useCelular } from './celular';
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
export interface ProximaTarefa {
    titulo: string;
    ir: () => void;
}

/** Com o escritório ligado a mesa abre numa caixa sobre a cena, e quem fecha volta ao escritório (ou segue para a tarefa). */
export interface NoEscritorio {
    irParaATarefa: () => void;
}

export default function MesaDaEra({ mesa, saindo = false, proxima, emCaixa = null }: { mesa: EstadoDaMesa; saindo?: boolean; /** Tarefa atual concluída: o botão leva à seguinte, e não de volta ao código que já passou. */ proxima?: ProximaTarefa | null; emCaixa?: NoEscritorio | null }) {
    const reduzir = useReduzirMovimento();
    const celular = useCelular();
    const { Canal, fundo } = canalDaEra(mesa.era);
    const raiz = useRef<HTMLDivElement>(null);

    // No celular, a mesa abre na lista. Uma mensagem aberta (pelo toque, pela chegada ou pelo "Seguir") passa para a
    // leitura; o Voltar só muda a vista, então não reabre a leitura sozinho.
    const [vista, setVista] = useState<'lista' | 'leitura'>(() => (mesa.novaId && mesa.novaId === mesa.ativaId ? 'leitura' : 'lista'));
    const ativaAnterior = useRef(mesa.ativaId);
    useEffect(() => {
        const mudou = ativaAnterior.current !== mesa.ativaId;
        ativaAnterior.current = mesa.ativaId;
        if (mesa.ativaId && (mudou || mesa.novaId === mesa.ativaId)) setVista('leitura');
    }, [mesa.ativaId, mesa.novaId]);

    useEffect(() => {
        raiz.current?.focus();
    }, []);

    const emChegada = mesa.visao.tipo === 'chegada';
    const levaAProxima = !emChegada && !!proxima;
    const rotulo = levaAProxima ? `Próxima tarefa: ${proxima.titulo}` : !emChegada ? (emCaixa ? 'Voltar ao escritório' : 'Ir para o código') : mesa.eUltimoGrupo ? 'Ir para a tarefa' : 'Seguir';
    // No escritório, o botão principal volta à cena; levar direto ao código é o secundário.
    const irParaATarefa = emCaixa && !emChegada && !levaAProxima ? (
        <button type="button" className="mesa-seguir mesa-seguir-sec" onClick={() => { if (saindo) return; mesa.seguir(); emCaixa.irParaATarefa(); }}>
            Ir para a tarefa
        </button>
    ) : null;
    const pularMesa = (
        <label className="mesa-pular">
            <input type="checkbox" checked={mesa.pular} onChange={(e) => mesa.definirPular(e.target.checked)} /> Da próxima vez, ir direto ao código
        </label>
    );
    const seguir = () => {
        if (saindo) return;
        mesa.seguir();
        if (levaAProxima) proxima.ir();
    };
    const chaveDoCanal = `${mesa.visao.tipo}-${mesa.era}-${mesa.visao.tipo === 'chegada' ? mesa.visao.i : 0}`;
    const ativa = mesa.mensagens.find((m) => m.id === mesa.ativaId) ?? null;
    const titulo = ativa ? (ativa.assunto ?? ativa.de.nome) : '';

    return (
        <div
            ref={raiz}
            className={['mesa', saindo && 'mesa-saindo', celular && 'mesa-celular', emCaixa && 'mesa-em-caixa'].filter(Boolean).join(' ')}
            data-movimento={reduzir ? 'fade' : 'cheio'}
            data-celular-vista={celular ? vista : undefined}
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
            {celular && (
                <header className="mesa-faixa">
                    <span className="mesa-faixa-objeto" aria-hidden="true">{mesa.era}</span>
                    <span className="mesa-faixa-texto">
                        <b>Mesa · {mesDaChegada(mesa.mensagens, mesa.era)}</b>
                        <span>{rotuloDeNovas(naoLidasDoRemetente(mesa.mensagens, mesa.lidas), 'mensagem nova', 'mensagens novas')}</span>
                    </span>
                    <NomeDoJogador nome={mesa.nome} onSalvar={mesa.salvarNome} />
                </header>
            )}
            {celular && vista === 'leitura' && ativa && (
                <div className="mesa-topo">
                    <button type="button" className="mesa-voltar" onClick={() => setVista('lista')}>
                        <span aria-hidden="true">‹</span> Voltar
                    </button>
                    <h2 className="mesa-topo-titulo">{titulo}</h2>
                </div>
            )}
            <div className="mesa-canal" key={chaveDoCanal}>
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
                    // Tocar no papel abre a leitura no celular, mesmo se ele já era o aberto (o efeito só vê a troca).
                    onAbrir={(id) => {
                        if (celular) setVista('leitura');
                        mesa.abrir(id);
                    }}
                    onResponder={mesa.responder}
                />
                </Suspense>
            </div>
            {celular ? (
                <div className="mesa-barra">
                    {pularMesa}
                    {irParaATarefa}
                    <button type="button" className="mesa-seguir" onClick={seguir}>
                        {rotulo} <span aria-hidden="true">▸</span>
                    </button>
                </div>
            ) : (
                <div className="mesa-controles">
                    <NomeDoJogador nome={mesa.nome} onSalvar={mesa.salvarNome} />
                    {pularMesa}
                    {irParaATarefa}
                    <button type="button" className="mesa-seguir" onClick={seguir}>
                        {rotulo} <span aria-hidden="true">▸</span>
                    </button>
                </div>
            )}
        </div>
    );
}
