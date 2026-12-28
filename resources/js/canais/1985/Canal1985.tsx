import './canal1985.css';

import { useEffect, useMemo, useRef, useState } from 'react';

import { comRespostasDoJogador } from '../conversa';
import type { CanalProps, MensagemDeTarefa } from '../tipos';
import { type Chegada, NOME_DO_PAPEL, chegadaDo, doJogador, papelDa, remetente, respondida, selo } from './modelo';
import { Caderno, Caneca, Folhinha, MESES, IconeDoPapel, Impressora, Micro, Telefone } from './objetos';
import { Bilhete, FormularioContinuo, Ligacao, carimboDa } from './papeis';
import { resumo, textoPlano } from './texto';

/** Quanto a impressora fica trabalhando depois que um memorando chega. */
export const TEMPO_DE_IMPRESSAO = 3600;

/** Quebra um texto em linhas de até `largura` colunas, para a tela de 80 colunas... bem, de 22. */
export function quebrar(texto: string, largura: number): string[] {
    const linhas: string[] = [];
    let atual = '';
    for (const palavra of texto.split(/\s+/).filter(Boolean)) {
        if (atual && (atual + ' ' + palavra).length > largura) {
            linhas.push(atual);
            atual = palavra;
        } else {
            atual = atual ? `${atual} ${palavra}` : palavra;
        }
    }
    if (atual) linhas.push(atual);
    return linhas;
}

/** O que o fósforo do micro mostra: o pedido da mensagem aberta (ou da última que pediu algo). */
export function telaDoMicro(mensagens: readonly MensagemDeTarefa[], ativa: MensagemDeTarefa | null): string[] {
    const fonte = ativa?.pedido ? ativa : [...mensagens].reverse().find((m) => m.pedido);
    if (!fonte?.pedido) return ['A>DIR *.TXT', 'NENHUM PEDIDO'];
    return ['A>TYPE PEDIDO', ...quebrar(fonte.pedido.toUpperCase(), 18)].slice(0, 6);
}

/** O dia da última mensagem datada ("qua, 16 de janeiro"). Sem data, a folhinha fica em março sem dia marcado. */
export function diaDaFolhinha(mensagens: readonly MensagemDeTarefa[]): { dia: number; mes: number } {
    for (const m of [...mensagens].reverse()) {
        const achado = new RegExp(`(\\d{1,2}) de (${MESES.join('|')})`).exec(m.hora);
        if (achado) return { dia: Number(achado[1]), mes: MESES.indexOf(achado[2]) };
    }
    return { dia: 0, mes: 2 };
}

/** A mesa do dev em 1985: o micro, a impressora, o telefone e a pilha de papéis que chegaram. */
export default function Canal1985({
    mensagens: recebidas,
    respostas,
    ativaId,
    lidas,
    novaId = null,
    nomeDoJogador,
    reduzirMovimento,
    onAbrir,
    onResponder,
}: CanalProps) {
    // A resposta escolhida entra na pilha como o bilhete do jogador (cópia em carbono), a menos que a lista já a traga.
    const mensagens = useMemo(() => (respostas ? comRespostasDoJogador(recebidas, respostas) : recebidas), [recebidas, respostas]);
    const ativa = mensagens.find((m) => m.id === ativaId) ?? null;
    const nova = mensagens.find((m) => m.id === novaId) ?? null;
    const papelNovo = nova ? papelDa(nova) : null;

    // Cada mensagem nova anima uma vez só, mesmo que o jogador abra outra e volte.
    const animadas = useRef(new Set<string>());
    const chegadaDaAtiva: Chegada | null =
        ativa && ativa.id === novaId && !animadas.current.has(ativa.id) ? chegadaDo(papelDa(ativa), reduzirMovimento) : null;
    useEffect(() => {
        if (ativa && chegadaDaAtiva) animadas.current.add(ativa.id);
    }, [ativa, chegadaDaAtiva]);

    // A impressora trabalha um pouco quando chega memorando ou listagem.
    const [imprimindo, setImprimindo] = useState(false);
    useEffect(() => {
        if (!novaId || (papelNovo !== 'memorando' && papelNovo !== 'listagem')) return;
        if (reduzirMovimento) return;
        setImprimindo(true);
        const t = window.setTimeout(() => setImprimindo(false), TEMPO_DE_IMPRESSAO);
        return () => window.clearTimeout(t);
    }, [novaId, papelNovo, reduzirMovimento]);

    const tocando = nova !== null && papelNovo === 'telefone' && !lidas.has(nova.id) && ativaId !== nova.id;
    const emLigacao = ativa !== null && papelDa(ativa) === 'telefone';
    const naoLidas = mensagens.filter((m) => selo(m, lidas) === 'novo').length;
    const pilha = [...mensagens].reverse();

    return (
        <section className="c85" data-epoca="1985" data-reduzir={reduzirMovimento || undefined} aria-label="Mesa do dev, 1985">
            <div className="c85-fundo">
                <div className="c85-parede" aria-hidden="true" />
                <div className="c85-folhinha-lugar">
                    <Folhinha {...diaDaFolhinha(mensagens)} />
                </div>
                <div className="c85-tampo-fundo" aria-hidden="true" />
                <div className="c85-objetos">
                    {tocando && nova ? (
                        <button type="button" className="c85-objeto-botao c85-telefone-lugar" onClick={() => onAbrir(nova.id)} aria-label={`O telefone está tocando: atender ${remetente(nova.de)?.nome ?? ''}`}>
                            <Telefone tocando={!reduzirMovimento} />
                            <span className="c85-etiqueta c85-etiqueta-toca">Atender</span>
                        </button>
                    ) : (
                        <div className="c85-telefone-lugar">
                            <Telefone tocando={false} fora={emLigacao} />
                        </div>
                    )}
                    <div className="c85-micro-lugar">
                        <Micro linhas={telaDoMicro(mensagens, ativa)} />
                    </div>
                    <div className="c85-impressora-lugar">
                        <Impressora imprimindo={imprimindo} />
                    </div>
                </div>
            </div>

            <div className="c85-mesa">
                <nav className="c85-pilha" aria-label="Pilha de papéis">
                    <h2 className="c85-pilha-titulo">
                        Pilha da mesa <span>{naoLidas > 0 ? `${naoLidas} ${naoLidas === 1 ? 'novo' : 'novos'}` : 'tudo lido'}</span>
                    </h2>
                    {mensagens.length === 0 ? (
                        <p className="c85-pilha-vazia">Mesa limpa. Quando chegar uma demanda, ela cai aqui.</p>
                    ) : (
                        <ol className="c85-pilha-lista">
                            {pilha.map((m) => {
                                const p = papelDa(m);
                                const s = selo(m, lidas);
                                const r = remetente(m.de);
                                const c = carimboDa(m);
                                return (
                                    <li key={m.id} className={`c85-folha c85-folha-${p}`} data-selo={s}>
                                        <button
                                            type="button"
                                            onClick={() => onAbrir(m.id)}
                                            aria-current={m.id === ativaId ? 'true' : undefined}
                                            aria-label={`${NOME_DO_PAPEL[p]} ${doJogador(m.de) ? 'seu' : `de ${r?.nome}`}, ${m.hora}${s === 'novo' ? ', não lido' : s === 'lido' ? ', lido' : ''}${c ? `, ${c.texto.toLowerCase()}` : ''}`}
                                        >
                                            <IconeDoPapel papel={p} />
                                            <span className="c85-folha-texto">
                                                <span className="c85-folha-de">{doJogador(m.de) ? 'Sua resposta' : r?.nome}</span>
                                                <span className="c85-folha-assunto">{m.assunto ?? resumo(m.corpo, 54)}</span>
                                            </span>
                                            <span className="c85-folha-marcas" aria-hidden="true">
                                                <span className="c85-folha-hora">{m.hora.split('·').pop()?.trim()}</span>
                                                <span className={`c85-folha-selo c85-folha-selo-${s}`}>{s === 'novo' ? 'NOVO' : s === 'lido' ? 'LIDO' : 'CÓPIA'}</span>
                                                {c && <span className={`c85-folha-carimbo c85-carimbo-${c.classe}`}>{c.texto}</span>}
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ol>
                    )}
                </nav>

                <div className="c85-leitura">
                    {ativa ? (
                        <PapelAberto
                            key={ativa.id}
                            mensagem={ativa}
                            mensagens={mensagens}
                            chegada={chegadaDaAtiva}
                            nomeDoJogador={nomeDoJogador}
                            lida={lidas.has(ativa.id)}
                            onResponder={onResponder}
                        />
                    ) : (
                        <div className="c85-nada-aberto">
                            <p>{mensagens.length === 0 ? 'Nenhuma demanda na mesa por enquanto.' : 'Nada aberto. Pegue um papel da pilha para ler.'}</p>
                        </div>
                    )}
                </div>
                <div className="c85-canto" aria-hidden="true">
                    <Caderno />
                    <Caneca />
                </div>
            </div>
        </section>
    );
}

function PapelAberto({
    mensagem,
    mensagens,
    chegada,
    nomeDoJogador,
    lida,
    onResponder,
}: {
    mensagem: MensagemDeTarefa;
    mensagens: readonly MensagemDeTarefa[];
    chegada: Chegada | null;
    nomeDoJogador: string;
    lida: boolean;
    onResponder?: CanalProps['onResponder'];
}) {
    // A chegada vale só para a montagem: se a mesa re-renderizar, o papel não imprime de novo.
    const [chegadaFixa] = useState(chegada);
    const papel = papelDa(mensagem);
    const numero = mensagens.filter((m) => papelDa(m) === 'memorando' || papelDa(m) === 'listagem').findIndex((m) => m.id === mensagem.id) + 41;
    const props = { mensagem, papel, chegada: chegadaFixa, nomeDoJogador, numero, lida };
    const respostaId = respondida(mensagem, mensagens);
    const textoEnviado = respostaId ? textoPlano(mensagem.respostas!.find((r) => r.id === respostaId)!.texto) : null;
    const podeResponder = !!onResponder && !doJogador(mensagem.de) && !!mensagem.respostas?.length;

    return (
        <div className="c85-aberto">
            {papel === 'telefone' ? <Ligacao {...props} /> : papel === 'bilhete' ? <Bilhete {...props} /> : <FormularioContinuo {...props} />}
            {/* A resposta enviada aparece logo abaixo do papel, como balão do jogador: no celular, a seção de rascunhos fica longe. */}
            {textoEnviado !== null && (
                <figure className="c85-balao-voce" aria-label={`Sua resposta: ${textoEnviado}`}>
                    <figcaption>Você</figcaption>
                    <p>{textoEnviado}</p>
                </figure>
            )}
            {podeResponder && (
                <section className="c85-rascunhos" aria-label="Rascunhos de resposta">
                    {textoEnviado !== null ? (
                        <p className="c85-respondido">
                            <span className="c85-carimbo c85-carimbo-enviado">ENVIADO</span>
                            Resposta colada no papel.
                        </p>
                    ) : (
                        <>
                            <h3>
                                Rascunhos de resposta <span>escolha um para colar no papel (muda só o tom)</span>
                            </h3>
                            <ul>
                                {mensagem.respostas!.map((r) => (
                                    <li key={r.id}>
                                        <button type="button" className="c85-rascunho" onClick={() => onResponder!(mensagem.id, r.id)}>
                                            {r.texto}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                </section>
            )}
        </div>
    );
}
