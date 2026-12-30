import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { eraDaFase, personalizar } from '../../canais/conversa';
import type { MensagemDeTarefa } from '../../canais/tipos';
import type { RespostaDaTentativa } from '../../tipos';
import { guardarNome, guardarResposta, marcarLidas } from './api';
import { guardarPularMesa, lerPularMesa } from './preferencia';
import type { GrupoDeChegada, MesaDoServidor } from './tipos';

export const NOME_PADRAO = 'Dev';

export type Visao = { tipo: 'chegada'; i: number } | { tipo: 'tarefa' };

/** A resposta de um envio pode trazer a conversa da tarefa atualizada (a próxima etapa, o fechamento). */
type RespostaComMensagens = RespostaDaTentativa & { mensagens?: MensagemDeTarefa[] | null };

const doRemetente = (m: MensagemDeTarefa) => 'papel' in m.de;

function primeiraNaoLida(lista: readonly MensagemDeTarefa[], lidas: ReadonlySet<string>): MensagemDeTarefa | undefined {
    return lista.find((m) => doRemetente(m) && !lidas.has(m.id));
}

/** A demanda é a primeira mensagem sem etapa. */
function demandaDe(lista: readonly MensagemDeTarefa[]): MensagemDeTarefa | undefined {
    return lista.find((m) => m.etapa === null && doRemetente(m));
}

/** Põe a conversa nova nos grupos de chegada: o que já existia fica onde estava, o que chegou entra no grupo da mensagem anterior. */
export function reagrupar(grupos: readonly GrupoDeChegada[], lista: readonly MensagemDeTarefa[]): GrupoDeChegada[] {
    const grupoDe = new Map<string, number>();
    grupos.forEach((g, i) => g.mensagens.forEach((m) => grupoDe.set(m.id, i)));
    const saida = grupos.map((g) => ({ ...g, mensagens: [] as MensagemDeTarefa[] }));
    let atual = 0;
    for (const m of lista) {
        atual = grupoDe.get(m.id) ?? atual;
        saida[atual]?.mensagens.push(m);
    }
    return saida;
}

/**
 * O estado da mesa do dev: que conversa está à vista, o que já foi lido e respondido, o que acabou de chegar e o nome
 * que entra nos textos. O servidor decide o que existe; aqui só se decide o que mostrar agora.
 */
export function useMesa(mesa: MesaDoServidor | null, fase: number, tarefaId: string, resposta: RespostaDaTentativa | null, nomeDoPerfil: string | null) {
    const [porTarefa, setPorTarefa] = useState<Record<string, MensagemDeTarefa[]>>(() => ({ ...(mesa?.tarefas ?? {}) }));
    const [grupos, setGrupos] = useState<GrupoDeChegada[]>(() => mesa?.chegada ?? []);
    const [lidas, setLidas] = useState<Set<string>>(() => new Set(mesa?.lidas ?? []));
    const [respostas, setRespostas] = useState<Record<string, string>>(() => ({ ...(mesa?.respostas ?? {}) }));
    const [nome, setNomeEstado] = useState(() => mesa?.nome ?? nomeDoPerfil ?? NOME_PADRAO);

    const lista = porTarefa[tarefaId] ?? [];
    // "Ir direto ao código": a mesa não abre sozinha; o que chegou continua na conversa, com o selo de não lidas.
    const [pular, setPularEstado] = useState(lerPularMesa);

    // Onde a mesa começa: na chegada (abertura ou ponte) se ainda há o que ler; senão, na demanda nova da tarefa.
    const [inicio] = useState(() => {
        const l = new Set(mesa?.lidas ?? []);
        if (pular) return { visao: { tipo: 'tarefa' } as Visao, aberta: false, ativaId: null as string | null, novaId: null as string | null };
        const g = (mesa?.chegada ?? []).findIndex((x) => primeiraNaoLida(x.mensagens, l));
        if (g >= 0) {
            const m = primeiraNaoLida(mesa!.chegada![g].mensagens, l)!;
            return { visao: { tipo: 'chegada', i: g } as Visao, aberta: true, ativaId: m.id as string | null, novaId: m.id as string | null };
        }
        const d = demandaDe(mesa?.tarefas[tarefaId] ?? []);
        if (d && !l.has(d.id)) return { visao: { tipo: 'tarefa' } as Visao, aberta: true, ativaId: d.id as string | null, novaId: d.id as string | null };
        return { visao: { tipo: 'tarefa' } as Visao, aberta: false, ativaId: null as string | null, novaId: null as string | null };
    });
    const [visao, setVisao] = useState<Visao>(inicio.visao);
    const [aberta, setAberta] = useState(inicio.aberta);
    const [ativaId, setAtivaId] = useState<string | null>(inicio.ativaId);
    const [novaId, setNovaId] = useState<string | null>(inicio.novaId);
    const [avisoId, setAvisoId] = useState<string | null>(() => {
        if (inicio.aberta || pular) return null;
        const nao = primeiraNaoLida([...(mesa?.tarefas[tarefaId] ?? [])].reverse(), new Set(mesa?.lidas ?? []));
        return nao?.id ?? null;
    });

    const conversaDaVisao = visao.tipo === 'chegada' ? (grupos[visao.i]?.id ?? tarefaId) : tarefaId;
    const eraDaVisao = visao.tipo === 'chegada' ? (grupos[visao.i]?.era ?? eraDaFase(fase)) : eraDaFase(fase);
    const doGrupo = visao.tipo === 'chegada' ? (grupos[visao.i]?.mensagens ?? []) : lista;

    const bruta = doGrupo;
    const mensagens = useMemo(() => bruta.map((m) => personalizar(m, nome)), [bruta, nome]);

    // ---- ler: abrir uma mensagem a marca como lida (e guarda no servidor, sem esperar)
    const marcar = useCallback((conversa: string, ids: string[]) => {
        const novas = ids.filter(Boolean);
        if (novas.length === 0) return;
        setLidas((a) => {
            if (novas.every((id) => a.has(id))) return a;
            const b = new Set(a);
            novas.forEach((id) => b.add(id));
            void marcarLidas(conversa, novas);
            return b;
        });
    }, []);

    useEffect(() => {
        if (aberta && ativaId) marcar(conversaDaVisao, [ativaId]);
        setAvisoId((a) => (a === ativaId && aberta ? null : a));
    }, [aberta, ativaId, conversaDaVisao, marcar]);

    // ---- troca de tarefa: demanda ainda fechada abre a mesa; se só há mensagem nova, é aviso
    const tarefaAnterior = useRef(tarefaId);
    useEffect(() => {
        if (tarefaAnterior.current === tarefaId) return;
        tarefaAnterior.current = tarefaId;
        const l = porTarefa[tarefaId] ?? [];
        const d = demandaDe(l);
        setVisao({ tipo: 'tarefa' });
        if (d && !lidas.has(d.id) && !pular) {
            setAtivaId(d.id);
            setNovaId(d.id);
            setAberta(true);
            setAvisoId(null);
        } else {
            setAberta(false);
            setAtivaId(null);
            const nao = primeiraNaoLida([...l].reverse(), lidas);
            setAvisoId(pular ? null : (nao?.id ?? null));
        }
        // Só reage à troca de tarefa.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tarefaId]);

    // ---- chegada de mensagem depois de um envio: a próxima etapa, o fechamento
    const ultimaResposta = useRef<RespostaDaTentativa | null>(resposta);
    useEffect(() => {
        if (resposta === ultimaResposta.current) return;
        ultimaResposta.current = resposta;
        const nova = (resposta as RespostaComMensagens | null)?.mensagens;
        if (!resposta || !nova) return;
        const alvo = resposta.tarefa;
        setPorTarefa((a) => {
            const antes = new Set((a[alvo] ?? []).map((m) => m.id));
            const chegaram = nova.filter((m) => !antes.has(m.id) && doRemetente(m));
            if (chegaram.length > 0 && alvo === tarefaId) {
                // O aviso é da mensagem principal (a etapa, o fechamento), não da variante de tom que vem junto.
                const ultima = [...chegaram].reverse().find((m) => !m.respondeA) ?? chegaram[chegaram.length - 1];
                setNovaId(ultima.id);
                setAvisoId(ultima.id);
            }
            return { ...a, [alvo]: nova };
        });
    }, [resposta, tarefaId]);

    // ---- ações
    const abrir = useCallback((id: string) => {
        setAtivaId(id);
        setAberta(true);
    }, []);

    /** Abre a mesa: numa mensagem pedida, na mais nova que ainda não foi lida, ou na demanda. */
    const abrirMesa = useCallback(
        (id?: string) => {
            setVisao({ tipo: 'tarefa' });
            const alvo = id ?? primeiraNaoLida([...lista].reverse(), lidas)?.id ?? demandaDe(lista)?.id ?? lista[lista.length - 1]?.id ?? null;
            setAtivaId(alvo);
            setAberta(true);
            setAvisoId(null);
        },
        [lista, lidas],
    );

    const fecharMesa = useCallback(() => {
        setAberta(false);
        // O jogador sai da chegada: o que não leu conta como visto, para ela não voltar a cada visita.
        if (visao.tipo === 'chegada') {
            grupos.forEach((g) => marcar(g.id, g.mensagens.filter((m) => doRemetente(m)).map((m) => m.id)));
            setVisao({ tipo: 'tarefa' });
            const d = demandaDe(porTarefa[tarefaId] ?? []);
            if (d && !lidas.has(d.id)) {
                setAtivaId(d.id);
                setNovaId(d.id);
                setAberta(true);
            }
        }
    }, [visao, grupos, marcar, porTarefa, tarefaId, lidas]);

    /** "Seguir": do grupo da chegada ao próximo; do último, à tarefa. */
    const seguir = useCallback(() => {
        if (visao.tipo !== 'chegada') {
            setAberta(false);
            return;
        }
        const atual = grupos[visao.i];
        if (atual) marcar(atual.id, atual.mensagens.filter(doRemetente).map((m) => m.id));
        const proximo = visao.i + 1;
        if (proximo < grupos.length) {
            setVisao({ tipo: 'chegada', i: proximo });
            const m = primeiraNaoLida(grupos[proximo].mensagens, lidas) ?? grupos[proximo].mensagens[0];
            setAtivaId(m?.id ?? null);
            setNovaId(m?.id ?? null);
        } else {
            setVisao({ tipo: 'tarefa' });
            const d = demandaDe(porTarefa[tarefaId] ?? []);
            if (d && !lidas.has(d.id)) {
                setAtivaId(d.id);
                setNovaId(d.id);
            } else {
                setAberta(false);
            }
        }
    }, [visao, grupos, marcar, porTarefa, tarefaId, lidas]);

    const responder = useCallback(
        (mensagemId: string, respostaId: string) => {
            if (respostas[mensagemId]) return;
            setRespostas((a) => ({ ...a, [mensagemId]: respostaId }));
            void guardarResposta(conversaDaVisao, mensagemId, respostaId).then((nova) => {
                if (!nova) return;
                const antes = new Set(doGrupo.map((m) => m.id));
                const replica = nova.find((m) => !antes.has(m.id) && m.respondeA === respostaId);
                if (visao.tipo === 'chegada') setGrupos((g) => reagrupar(g, nova));
                else setPorTarefa((a) => ({ ...a, [tarefaId]: nova }));
                // A réplica do remetente chega como qualquer mensagem nova, com a animação do canal.
                if (replica) {
                    setNovaId(replica.id);
                    setAtivaId(replica.id);
                }
            });
        },
        [respostas, conversaDaVisao, visao.tipo, tarefaId, doGrupo],
    );

    const salvarNome = useCallback((novo: string) => {
        const limpo = novo.replace(/\s+/g, ' ').trim().slice(0, 40);
        if (limpo === '') return;
        setNomeEstado(limpo);
        void guardarNome(limpo);
    }, []);

    // ---- o que o resto da página lê
    const naoLidas = useMemo(() => lista.filter((m) => doRemetente(m) && !lidas.has(m.id)).length, [lista, lidas]);
    const comPedido = useMemo(() => [...lista].reverse().find((m) => m.pedido), [lista]);
    const aviso = useMemo(() => {
        const m = avisoId ? lista.find((x) => x.id === avisoId) : undefined;
        return m && !aberta && !lidas.has(m.id) ? personalizar(m, nome) : null;
    }, [avisoId, lista, aberta, lidas, nome]);

    return {
        temMesa: mesa !== null && (lista.length > 0 || grupos.length > 0),
        temConversa: lista.length > 0,
        /** A conversa crua da tarefa atual, em ordem de chegada (o escritório conta daqui o "novo" de cada objeto). */
        daTarefa: lista,
        aberta,
        visao,
        era: eraDaVisao,
        /** Todas as épocas que a mesa pode mostrar nesta fase (a chegada passa por mais de uma), para baixar os canais antes. */
        eras: [...new Set([...grupos.map((g) => g.era), eraDaFase(fase)])],
        mensagens,
        lidas,
        respostas,
        ativaId,
        novaId,
        nome,
        naoLidas,
        pedido: comPedido ? personalizar(comPedido, nome) : null,
        /** O pedido da demanda inteira, para quando o da etapa atual é outro. */
        pedidoDaDemanda: (() => {
            const d = demandaDe(lista);
            return d?.pedido && d.id !== comPedido?.id ? personalizar(d, nome).pedido! : null;
        })(),
        aviso,
        eUltimoGrupo: visao.tipo !== 'chegada' || visao.i >= grupos.length - 1,
        dispensarAviso: () => setAvisoId(null),
        pular,
        definirPular: (valor: boolean) => {
            guardarPularMesa(valor);
            setPularEstado(valor);
        },
        abrir,
        abrirMesa,
        fecharMesa,
        seguir,
        responder,
        salvarNome,
    };
}

export type EstadoDaMesa = ReturnType<typeof useMesa>;
