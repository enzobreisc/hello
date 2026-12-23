import { useState } from 'react';

import type { MensagemDeTarefa } from '../tipos';
import { Anexos } from './Anexos';
import type { Mesa } from './mesa';
import { COLUNAS, type Coluna, colunaDoCartao, doJogador, horaCurta, listaDoCartao, remetente, selo } from './modelo';
import { Avatar } from './Prosa';
import Respostas from './Respostas';
import { Corpo, resumo } from './texto';

/** Cartões dos colegas: só cenário, para o quadro não parecer vazio. Não abrem. */
const CARTOES_DO_TIME: { coluna: Coluna; titulo: string; quem: string; cor: string; etiqueta: string }[] = [
    { coluna: 'afazer', titulo: 'Banner da campanha de julho', quem: 'Carol', cor: '#F2A56B', etiqueta: 'marketing' },
    { coluna: 'afazer', titulo: 'Atualizar os termos de uso', quem: 'Bia', cor: '#F28E8E', etiqueta: 'site' },
    { coluna: 'fazendo', titulo: 'Trocar o build pelo do framework novo', quem: 'Leo', cor: '#7AD0E0', etiqueta: 'front' },
    { coluna: 'revisao', titulo: 'Foto do prestador em tamanho menor', quem: 'Leo', cor: '#7AD0E0', etiqueta: 'front' },
    { coluna: 'feito', titulo: 'Backup do banco toda madrugada', quem: 'Seu Armando', cor: '#A5D67B', etiqueta: 'infra' },
];

/** O quadro de tarefas (Mural): quatro colunas e o cartão da tarefa, que anda sozinho conforme as etapas passam. */
export default function Mural({ mensagens, todas, mesa }: { mensagens: MensagemDeTarefa[]; todas: MensagemDeTarefa[]; mesa: Mesa }) {
    const doQuadro = mensagens.filter((m) => !doJogador(m.de));
    const temTarefa = todas.some((m) => !doJogador(m.de));
    const coluna = colunaDoCartao(todas);
    const lista = listaDoCartao(todas);
    const capa = doQuadro[0] ?? todas.find((m) => !doJogador(m.de)) ?? null;
    const titulo = capa ? (capa.assunto ?? resumo(capa.corpo, 48)) : '';
    const tarefa = capa?.tarefa ?? '';
    const naoLidas = doQuadro.filter((m) => selo(m, mesa.lidas) === 'novo').length;
    // Fechar o cartão vale até o jogador abrir outra mensagem (o contrato não tem "fechar").
    const [fechadoEm, setFechadoEm] = useState<string | null>(null);
    const aberto = doQuadro.some((m) => m.id === mesa.ativaId) && fechadoEm !== mesa.ativaId;
    const alvo = doQuadro.find((m) => selo(m, mesa.lidas) === 'novo') ?? doQuadro.at(-1) ?? capa;
    const urgente = todas.some((m) => !doJogador(m.de) && m.urgencia === 'alta' && m.tipo === 'urgencia');
    const chegada = doQuadro.map((m) => mesa.chegadaDe(m.id)).find(Boolean) ?? undefined;
    const feitos = lista.filter((i) => i.feito).length;

    return (
        <div className="c15-mural" data-aberto={aberto || undefined}>
            <header className="c15-mural-topo">
                <h2>Quadro do time</h2>
                <p>Mão na Roda · sprint da semana</p>
            </header>
            <div className="c15-mural-corpo">
                <div className="c15-colunas">
                    {COLUNAS.map((c) => (
                        <section key={c.id} className="c15-coluna" aria-label={`Coluna ${c.nome}`}>
                            <h3>
                                {c.nome}
                                <span>{CARTOES_DO_TIME.filter((x) => x.coluna === c.id).length + (temTarefa && coluna === c.id ? 1 : 0)}</span>
                            </h3>
                            <ul>
                                {temTarefa && coluna === c.id && alvo && (
                                    <li>
                                        <button
                                            type="button"
                                            className="c15-cartao c15-cartao-seu"
                                            data-chegada={chegada}
                                            data-novo={naoLidas > 0 || undefined}
                                            aria-current={aberto ? 'true' : undefined}
                                            onClick={() => {
                                                setFechadoEm(null);
                                                mesa.abrir(alvo.id);
                                            }}
                                            aria-label={`Cartão ${tarefa}: ${titulo}, coluna ${c.nome}, ${feitos} de ${lista.length} etapas${naoLidas ? `, ${naoLidas} ${naoLidas === 1 ? 'novidade' : 'novidades'}` : ''}`}
                                        >
                                            <span className="c15-cartao-faixa" aria-hidden="true" />
                                            <span className="c15-cartao-titulo">{titulo}</span>
                                            <span className="c15-cartao-pe">
                                                <span className="c15-tag">{tarefa}</span>
                                                {urgente && <span className="c15-marca c15-marca-urgente">urgente</span>}
                                                {lista.length > 0 && (
                                                    <span className={`c15-cartao-lista${feitos === lista.length ? ' c15-cartao-lista-ok' : ''}`}>
                                                        ✓ {feitos}/{lista.length}
                                                    </span>
                                                )}
                                                {naoLidas > 0 && <span className="c15-contador">{naoLidas}</span>}
                                                <Avatar nome={mesa.nome} cor="#FFD84A" tamanho="pequeno" />
                                            </span>
                                        </button>
                                    </li>
                                )}
                                {CARTOES_DO_TIME.filter((x) => x.coluna === c.id).map((x) => (
                                    <li key={x.titulo} aria-hidden="true">
                                        <div className="c15-cartao c15-cartao-time">
                                            <span className="c15-cartao-titulo">{x.titulo}</span>
                                            <span className="c15-cartao-pe">
                                                <span className="c15-tag">{x.etiqueta}</span>
                                                <Avatar nome={x.quem} cor={x.cor} tamanho="pequeno" />
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>

                {aberto && capa && <CartaoAberto capa={capa} doQuadro={doQuadro} titulo={titulo} todas={todas} mesa={mesa} onFechar={() => setFechadoEm(mesa.ativaId)} />}
            </div>
        </div>
    );
}

function CartaoAberto({
    capa,
    doQuadro,
    titulo,
    todas,
    mesa,
    onFechar,
}: {
    capa: MensagemDeTarefa;
    doQuadro: MensagemDeTarefa[];
    titulo: string;
    todas: MensagemDeTarefa[];
    mesa: Mesa;
    onFechar(): void;
}) {
    const lista = listaDoCartao(todas);
    const autor = remetente(capa.de);
    const comentarios = doQuadro.filter((m) => m.id !== capa.id);
    const ativa = doQuadro.find((m) => m.id === mesa.ativaId) ?? null;
    const descricao = doQuadro.includes(capa) ? capa : null;
    return (
        <article className="c15-cartao-aberto" aria-label={`Cartão: ${titulo}`} data-chegada={ativa ? (mesa.chegadaDe(ativa.id) ?? undefined) : undefined}>
            <header>
                <button type="button" className="c15-fechar" onClick={onFechar} aria-label="Fechar cartão">
                    ×
                </button>
                <span className="c15-tag">{capa.tarefa}</span>
                <h3>{titulo}</h3>
                <p className="c15-suave">
                    aberto por {autor?.nome} · {horaCurta(capa.hora)} · responsável: {mesa.nome}
                </p>
            </header>
            {descricao && (
                <section className="c15-cartao-secao" aria-label="Descrição" data-ativa={ativa?.id === capa.id || undefined}>
                    <h4>Descrição</h4>
                    <Corpo texto={capa.corpo} nome={mesa.nome} />
                    {capa.anexos?.length ? <Anexos anexos={capa.anexos} /> : null}
                </section>
            )}
            {lista.length > 0 && (
                <section className="c15-cartao-secao" aria-label="Etapas">
                    <h4>
                        Etapas <span className="c15-suave">{lista.filter((i) => i.feito).length} de {lista.length}</span>
                    </h4>
                    <ol className="c15-checklist">
                        {lista.map((i) => (
                            <li key={i.etapa} data-feito={i.feito || undefined}>
                                <span className="c15-caixinha" aria-hidden="true">
                                    {i.feito ? '✓' : ''}
                                </span>
                                <span>
                                    <span className="c15-visualmente-oculto">{i.feito ? 'Feita: ' : 'A fazer: '}</span>
                                    {i.pedido}
                                </span>
                            </li>
                        ))}
                    </ol>
                </section>
            )}
            {comentarios.length > 0 && (
                <section className="c15-cartao-secao" aria-label="Comentários">
                    <h4>Comentários</h4>
                    {comentarios.map((m) => {
                        const r = remetente(m.de)!;
                        return (
                            <div key={m.id} className="c15-comentario" data-ativa={m.id === ativa?.id || undefined}>
                                <Avatar nome={r.nome} cor={r.cor} tamanho="pequeno" />
                                <div>
                                    <p className="c15-comentario-de">
                                        <strong>{r.nome}</strong> <span className="c15-suave">{horaCurta(m.hora)}</span>
                                    </p>
                                    <Corpo texto={m.corpo} nome={mesa.nome} />
                                    {m.anexos?.length ? <Anexos anexos={m.anexos} /> : null}
                                </div>
                            </div>
                        );
                    })}
                </section>
            )}
            {ativa && mesa.responder && (
                <Respostas mensagem={ativa} respostaId={mesa.respostaDe(ativa)} rotulo="Comentar" onResponder={(rid) => mesa.responder!(ativa, rid)} />
            )}
        </article>
    );
}
