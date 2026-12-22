import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { FalhaDeApi, enviarTentativa, novaChave, pedirPista } from './api';
import type { FaseDoJogo, PassoDoAgente, ProgressoDaTarefa, ProgressoDoJogador, RespostaDaTentativa, ResumoDePistas, TarefaDoJogo } from '../tipos';

export type SituacaoDoEnvio =
    | { tipo: 'ocioso' }
    | { tipo: 'enviando' }
    | { tipo: 'pronto'; resposta: RespostaDaTentativa }
    | { tipo: 'falha'; falha: FalhaDeApi };

const SEM_DICAS: ResumoDePistas = { liberadas: [], total: 0, proxima: null, tentativas: 0, gasto: 0 };

function lerRascunho(tarefa: TarefaDoJogo): string {
    try {
        return window.localStorage.getItem(`hello:codigo:${tarefa.id}:v${tarefa.versao}`) ?? tarefa.code;
    } catch {
        return tarefa.code;
    }
}

function guardarRascunho(tarefa: TarefaDoJogo, codigo: string): void {
    try {
        const chave = `hello:codigo:${tarefa.id}:v${tarefa.versao}`;
        if (codigo === tarefa.code) {
            window.localStorage.removeItem(chave);
        } else {
            window.localStorage.setItem(chave, codigo);
        }
    } catch {
        // Sem armazenamento (modo privado): o código só vive nesta página.
    }
}

/** Primeira tarefa ainda não concluída; se todas estão feitas, a primeira. */
function tarefaInicial(fase: FaseDoJogo, progresso: ProgressoDoJogador | null): number {
    const i = fase.tarefas.findIndex((t) => !progresso?.tarefas[t.id]?.concluida);
    // Fase toda feita: abre no desafio, onde fica o caminho para fechar a fase.
    return i < 0 ? fase.tarefas.length - 1 : i;
}

export interface Jogo {
    tarefa: TarefaDoJogo;
    indice: number;
    codigo: string;
    setCodigo: (c: string) => void;
    voltarAoInicial: () => void;
    irPara: (i: number) => void;
    proximaTarefa: () => void;
    progressoDe: (id: string) => ProgressoDaTarefa;
    /** Quantas tarefas a fase tem (5: quatro mais o desafio). */
    totalDeTarefas: number;
    concluidas: number;
    faseConcluida: boolean;
    /** Resposta mais recente da tarefa atual (ou null). */
    resposta: RespostaDaTentativa | null;
    /** Passos do agente que chegaram enquanto o envio ainda corre (streaming). */
    passosAoVivo: PassoDoAgente[];
    envio: SituacaoDoEnvio;
    enviando: boolean;
    /** Segundos até o limite de envios liberar; 0 quando livre. */
    espera: number;
    executar: () => Promise<void>;
    dicas: ResumoDePistas;
    pistaErro: string | null;
    liberarPista: () => Promise<void>;
    docAberto: boolean;
    setDocAberto: (a: boolean) => void;
}

/** O estado do jogo na página da fase: tarefa atual, código de cada tarefa, envio, progresso e pistas. */
export function useJogo(fase: FaseDoJogo, inicial: ProgressoDoJogador | null): Jogo {
    const [indice, setIndice] = useState(() => tarefaInicial(fase, inicial));
    const [codigos, setCodigos] = useState<Record<string, string>>({});
    const [progresso, setProgresso] = useState<Record<string, ProgressoDaTarefa>>(inicial?.tarefas ?? {});
    const [respostas, setRespostas] = useState<Record<string, RespostaDaTentativa>>({});
    const [envio, setEnvio] = useState<SituacaoDoEnvio>({ tipo: 'ocioso' });
    const [espera, setEspera] = useState(0);
    const [pistaErro, setPistaErro] = useState<string | null>(null);
    const [docAberto, setDocAberto] = useState(false);
    const [passosAoVivo, setPassosAoVivo] = useState<PassoDoAgente[]>([]);
    // A mesma chave volta a ser usada se o envio falhou por rede com o mesmo código: sem tentativa dobrada.
    const pendente = useRef<{ tarefa: string; codigo: string; chave: string } | null>(null);
    const ocupado = useRef(false);

    const tarefa = fase.tarefas[indice];

    const codigo = codigos[tarefa.id] ?? lerRascunho(tarefa);

    const setCodigo = useCallback(
        (c: string) => {
            setCodigos((atual) => ({ ...atual, [tarefa.id]: c }));
            guardarRascunho(tarefa, c);
        },
        [tarefa],
    );

    useEffect(() => {
        if (espera <= 0) return;
        const id = window.setTimeout(() => setEspera((e) => Math.max(0, e - 1)), 1000);
        return () => window.clearTimeout(id);
    }, [espera]);

    const irPara = useCallback(
        (i: number) => {
            if (i < 0 || i >= fase.tarefas.length) return;
            setIndice(i);
            setEnvio({ tipo: 'ocioso' });
            setPistaErro(null);
            setDocAberto(false);
        },
        [fase.tarefas.length],
    );

    const progressoDe = useCallback((id: string): ProgressoDaTarefa => progresso[id] ?? { concluida: false, etapas: 0, dicas: SEM_DICAS }, [progresso]);

    const executar = useCallback(async () => {
        if (ocupado.current || espera > 0) return;
        ocupado.current = true;
        setDocAberto(false);
        setPistaErro(null);
        setEnvio({ tipo: 'enviando' });
        setPassosAoVivo([]);
        const reaproveita = pendente.current && pendente.current.tarefa === tarefa.id && pendente.current.codigo === codigo;
        const chave = reaproveita && pendente.current ? pendente.current.chave : novaChave();
        pendente.current = { tarefa: tarefa.id, codigo, chave };
        try {
            const r = await enviarTentativa(tarefa.id, codigo, chave, fase.numero === 6 ? (p) => setPassosAoVivo((a) => [...a, p]) : undefined);
            pendente.current = null;
            setRespostas((a) => ({ ...a, [tarefa.id]: r }));
            setProgresso((a) => {
                const antes = a[tarefa.id] ?? { concluida: false, etapas: 0, dicas: SEM_DICAS };
                return {
                    ...a,
                    [tarefa.id]: {
                        ...antes,
                        concluida: antes.concluida || r.concluida,
                        etapas: r.concluida ? r.etapas_total : Math.max(antes.etapas, r.etapas_concluidas),
                        dicas: { ...antes.dicas, tentativas: antes.dicas.tentativas + 1 },
                    },
                };
            });
            setEnvio({ tipo: 'pronto', resposta: r });
        } catch (e) {
            const falha = e instanceof FalhaDeApi ? e : new FalhaDeApi('servidor', 'Algo deu errado. Tente de novo.');
            // Só rede mantém a chave; resposta do servidor (mesmo de erro) fecha aquele envio.
            if (falha.tipo !== 'rede') pendente.current = null;
            if (falha.tipo === 'limite' && falha.esperar) setEspera(falha.esperar);
            setEnvio({ tipo: 'falha', falha });
        } finally {
            ocupado.current = false;
        }
    }, [codigo, espera, fase.numero, tarefa.id]);

    const liberarPista = useCallback(async () => {
        setPistaErro(null);
        try {
            const r = await pedirPista(tarefa.id);
            setProgresso((a) => ({ ...a, [tarefa.id]: { ...(a[tarefa.id] ?? { concluida: false, etapas: 0 }), dicas: r.dicas } }));
        } catch (e) {
            if (e instanceof FalhaDeApi) {
                setPistaErro(e.message);
                const dicas = e.dicas;
                if (dicas) setProgresso((a) => ({ ...a, [tarefa.id]: { ...(a[tarefa.id] ?? { concluida: false, etapas: 0 }), dicas } }));
            } else {
                setPistaErro('Não foi possível liberar a pista.');
            }
        }
    }, [tarefa.id]);

    const concluidas = useMemo(() => fase.tarefas.filter((t) => progresso[t.id]?.concluida).length, [fase.tarefas, progresso]);

    return {
        tarefa,
        indice,
        codigo,
        setCodigo,
        voltarAoInicial: () => setCodigo(tarefa.code),
        irPara,
        proximaTarefa: () => irPara(indice + 1),
        progressoDe,
        totalDeTarefas: fase.tarefas.length,
        concluidas,
        faseConcluida: concluidas === fase.tarefas.length,
        resposta: respostas[tarefa.id] ?? null,
        passosAoVivo,
        envio,
        enviando: envio.tipo === 'enviando',
        espera,
        executar,
        dicas: progressoDe(tarefa.id).dicas,
        pistaErro,
        liberarPista,
        docAberto,
        setDocAberto,
    };
}
