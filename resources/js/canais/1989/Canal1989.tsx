import './canal1989.css';

import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';

import { resumo, textoPlano } from '../1985/texto';
import { comRespostasDoJogador } from '../conversa';
import type { CanalProps, MensagemDeTarefa } from '../tipos';
import { type Chegada, type Papel, NOME_DO_PAPEL, chegadaDo, comNome, diaDa, doJogador, horaDaPilha, papelDa, remetente, respondida, selo } from './modelo';
import { Caneca, Disquetes, Fax, Folhinha, IconeDoPapel, Impressora, Modem, Pc, Telefone, type TelaDoPc } from './objetos';
import { CorreioBbs, Envelope, FaxFolha, Ligacao, Listagem, Memorando, type PapelProps, carimboDa } from './papeis';

/** Quanto o fax, o modem e a impressora ficam trabalhando depois que a mensagem chega. */
export const TEMPO_DE_TRABALHO = 3600;

/** Quebra um texto em linhas de até `largura` colunas, para a tela do PC. */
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

/**
 * O que a tela do PC mostra. Correio da BBS chegando e não lido: o aviso do correio.
 * Fora isso, o editor de C com o pedido da mensagem aberta (ou da última que pediu algo) em comentário.
 */
export function telaDoPc(mensagens: readonly MensagemDeTarefa[], ativa: MensagemDeTarefa | null, correioNovo: MensagemDeTarefa | null): TelaDoPc {
    if (correioNovo) {
        const de = remetente(correioNovo.de)?.nome ?? correioNovo.de.nome;
        return { modo: 'correio', linhas: ['1 MENSAGEM NOVA', `DE: ${de.toUpperCase()}`, ...quebrar(resumo(correioNovo.corpo, 70), 28).slice(0, 3)] };
    }
    const fonte = ativa?.pedido ? ativa : [...mensagens].reverse().find((m) => m.pedido);
    if (!fonte?.pedido) return { modo: 'editor', linhas: ['/* memória: 640k */', 'int main(void)', '{', '}'] };
    return { modo: 'editor', linhas: ['/* PEDIDO', ...quebrar(fonte.pedido, 27).slice(0, 6), '*/'] };
}

/** A mesa do dev em 1989: o PC com o modem, o fax, o telefone, a impressora e a pilha do que chegou. */
export default function Canal1989({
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
    // A resposta escolhida entra na conversa logo depois da mensagem (no terminal, se foi pela BBS; no envelope, nos outros casos).
    const mensagens = useMemo(
        () => (respostas ? comRespostasDoJogador(recebidas, respostas, nomeDoJogador) : recebidas),
        [recebidas, respostas, nomeDoJogador],
    );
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

    // O aparelho que recebe a mensagem trabalha um pouco: o fax puxa o papel, o modem pisca, a impressora imprime.
    const [trabalhando, setTrabalhando] = useState<Papel | null>(null);
    useEffect(() => {
        if (!novaId || !papelNovo || reduzirMovimento) return;
        if (papelNovo !== 'fax' && papelNovo !== 'bbs' && papelNovo !== 'listagem') return;
        setTrabalhando(papelNovo);
        const t = window.setTimeout(() => setTrabalhando(null), TEMPO_DE_TRABALHO);
        return () => window.clearTimeout(t);
    }, [novaId, papelNovo, reduzirMovimento]);

    // A mensagem nova ainda não foi pega: o objeto dela chama o jogador.
    const esperando = nova !== null && !lidas.has(nova.id) && ativaId !== nova.id && !doJogador(nova.de) ? nova : null;
    const esperandoPapel = esperando ? papelDa(esperando) : null;
    const emLigacao = ativa !== null && papelDa(ativa) === 'telefone';
    const naoLidas = mensagens.filter((m) => selo(m, lidas) === 'novo').length;
    const pilha = [...mensagens].reverse();
    const hoje = diaDa(null, mensagens) ?? { dia: 0, mes: 11 };
    const nomeDe = (m: MensagemDeTarefa) => remetente(m.de)?.nome ?? m.de.nome;

    const chamar = (papel: Papel, rotulo: string, acao: string, objeto: ReactNode, classe: string) =>
        esperando && esperandoPapel === papel ? (
            <button type="button" className={`c89-objeto-botao ${classe}`} onClick={() => onAbrir(esperando.id)} aria-label={`${rotulo}: ${acao.toLowerCase()} ${nomeDe(esperando)}`}>
                {objeto}
                <span className="c89-etiqueta">{acao}</span>
            </button>
        ) : (
            <div className={classe}>{objeto}</div>
        );

    return (
        <section className="c89" data-epoca="1989" data-reduzir={reduzirMovimento || undefined} aria-label="Mesa do dev, 1989">
            <div className="c89-fundo">
                <div className="c89-parede" aria-hidden="true" />
                <div className="c89-folhinha-lugar">
                    <Folhinha mes={hoje.mes} dia={hoje.dia} />
                </div>
                <div className="c89-tampo-fundo" aria-hidden="true" />
                <div className="c89-objetos">
                    {chamar(
                        'telefone',
                        'O telefone está tocando',
                        'Atender',
                        <Telefone tocando={esperandoPapel === 'telefone' && !reduzirMovimento} fora={emLigacao} />,
                        'c89-telefone-lugar',
                    )}
                    <div className="c89-estacao">
                        {chamar(
                            'bbs',
                            'Chegou correio na BBS',
                            'Ler o correio',
                            <Pc tela={telaDoPc(mensagens, ativa, esperandoPapel === 'bbs' ? esperando : null)} />,
                            'c89-pc-lugar',
                        )}
                        <div className="c89-modem-lugar">
                            <Modem recebendo={trabalhando === 'bbs' || (esperandoPapel === 'bbs' && !reduzirMovimento)} />
                        </div>
                    </div>
                    {chamar(
                        'fax',
                        'Chegou um fax',
                        'Pegar o fax',
                        <Fax recebendo={trabalhando === 'fax'} papel={esperandoPapel === 'fax'} />,
                        'c89-fax-lugar',
                    )}
                    <div className="c89-impressora-lugar">
                        <Impressora imprimindo={trabalhando === 'listagem'} />
                    </div>
                </div>
            </div>

            <div className="c89-mesa">
                <nav className="c89-pilha" aria-label="O que chegou">
                    <h2 className="c89-pilha-titulo">
                        Na mesa <span>{naoLidas > 0 ? `${naoLidas} ${naoLidas === 1 ? 'novo' : 'novos'}` : 'tudo lido'}</span>
                    </h2>
                    {mensagens.length === 0 ? (
                        <p className="c89-pilha-vazia">Mesa limpa. Quando chegar uma demanda, ela aparece aqui.</p>
                    ) : (
                        <ol className="c89-pilha-lista">
                            {pilha.map((m) => {
                                const p = papelDa(m);
                                const s = selo(m, lidas);
                                const c = carimboDa(m);
                                const seu = doJogador(m.de);
                                return (
                                    <li key={m.id} className={`c89-item c89-item-${p}`} data-selo={s}>
                                        <button
                                            type="button"
                                            onClick={() => onAbrir(m.id)}
                                            aria-current={m.id === ativaId ? 'true' : undefined}
                                            aria-label={`${NOME_DO_PAPEL[p]} ${seu ? 'seu' : `de ${nomeDe(m)}`}, ${m.hora}${s === 'novo' ? ', não lido' : s === 'lido' ? ', lido' : ''}${c ? `, ${c.texto.toLowerCase()}` : ''}`}
                                        >
                                            <IconeDoPapel papel={p} />
                                            <span className="c89-item-texto">
                                                <span className="c89-item-de">{seu ? 'Sua resposta' : nomeDe(m)}</span>
                                                <span className="c89-item-assunto">{comNome(m.assunto ?? resumo(m.corpo, 54), nomeDoJogador)}</span>
                                            </span>
                                            <span className="c89-item-marcas" aria-hidden="true">
                                                <span className="c89-item-hora">{horaDaPilha(m.hora)}</span>
                                                <span className={`c89-item-selo c89-item-selo-${s}`}>{s === 'novo' ? 'NOVO' : s === 'lido' ? 'LIDO' : 'ENVIADO'}</span>
                                                {c && <span className={`c89-item-carimbo c89-carimbo-${c.classe}`}>{c.texto}</span>}
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ol>
                    )}
                </nav>

                <div className="c89-leitura">
                    {ativa ? (
                        <Aberta
                            key={ativa.id}
                            mensagem={ativa}
                            mensagens={mensagens}
                            chegada={chegadaDaAtiva}
                            nomeDoJogador={nomeDoJogador}
                            lida={lidas.has(ativa.id)}
                            onResponder={onResponder}
                        />
                    ) : (
                        <div className="c89-nada-aberto">
                            <p>{mensagens.length === 0 ? 'Nenhuma demanda na mesa por enquanto.' : 'Nada aberto. Escolha o que ler na pilha.'}</p>
                        </div>
                    )}
                </div>
                <div className="c89-canto" aria-hidden="true">
                    <Disquetes />
                    <Caneca />
                </div>
            </div>
        </section>
    );
}

const COMPONENTE: Record<Papel, (p: PapelProps) => ReactNode> = {
    memorando: Memorando,
    fax: FaxFolha,
    bbs: CorreioBbs,
    telefone: Ligacao,
    bilhete: Envelope,
    listagem: Listagem,
};

function Aberta({
    mensagem,
    mensagens,
    chegada,
    nomeDoJogador,
    lida,
    onResponder,
}: Omit<PapelProps, 'chegada'> & { chegada: Chegada | null; onResponder?: CanalProps['onResponder'] }) {
    // A chegada vale só para a montagem: se a mesa re-renderizar, o papel não chega de novo.
    const [chegadaFixa] = useState(chegada);
    const papel = papelDa(mensagem);
    const Componente = COMPONENTE[papel];
    const respostaId = respondida(mensagem, mensagens);
    const podeResponder = !!onResponder && !doJogador(mensagem.de) && !!mensagem.respostas?.length;
    const naBbs = papel === 'bbs';

    return (
        <div className="c89-aberto">
            <Componente mensagem={mensagem} mensagens={mensagens} chegada={chegadaFixa} nomeDoJogador={nomeDoJogador} lida={lida} />
            {podeResponder && (
                <section className={`c89-respostas ${naBbs ? 'c89-respostas-bbs' : ''}`} aria-label="Respostas">
                    {respostaId ? (
                        <p className="c89-respondido">
                            <span className="c89-respondido-marca">{naBbs ? 'ENVIADA' : 'DEIXADO NA MESA'}</span>
                            Você respondeu: “{textoPlano(mensagem.respostas!.find((r) => r.id === respostaId)!.texto)}”
                        </p>
                    ) : (
                        <>
                            <h3>
                                {naBbs ? 'Responder pela BBS' : 'Responder com um bilhete'} <span>escolha uma (muda só o tom)</span>
                            </h3>
                            <ul>
                                {mensagem.respostas!.map((r) => (
                                    <li key={r.id}>
                                        <button type="button" className="c89-resposta" onClick={() => onResponder!(mensagem.id, r.id)}>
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
