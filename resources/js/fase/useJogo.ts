import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { router } from '@inertiajs/react';

import { FalhaDeApi, enviarTentativa, escolherModo, novaChave, pedirPista, pedirSolucao } from './api';
import { executarNoWorker } from '../executores';
import { executarNoNavegador } from '../executores/ponte';
import type { SaidaDeExecucao } from '../executores';
import { FalhaDeCasos, paraEnviar, pedirCasos } from '../executores/tarefa';
import { configDaFase } from './epocas';
import { modoValido } from './modos';
import type { DificuldadeDaFase, DificuldadeDaTarefa, FaseDoJogo, ModoDeJogo, PassoDoAgente, ProgressoDaTarefa, ProgressoDoJogador, RespostaDaTentativa, ResumoDePistas, SolucaoComentada, TarefaDoJogo } from '../tipos';

export type SituacaoDoEnvio =
    | { tipo: 'ocioso' }
    | { tipo: 'enviando' }
    | { tipo: 'pronto'; resposta: RespostaDaTentativa }
    | { tipo: 'falha'; falha: FalhaDeApi };

const SEM_DICAS: ResumoDePistas = { liberadas: [], total: 0, proxima: null, tentativas: 0, gasto: 0 };

/**
 * Onde o rascunho de uma tarefa fica no navegador. No Normal é a chave de sempre; no Fácil e no Difícil ela leva o
 * modo, para o rascunho de um modo nunca aparecer em outro. Ela NÃO muda de etapa para etapa: vencer uma etapa não
 * pode esconder o programa que o jogador já escreveu. O código inicial da etapa seguinte só entra por "Código inicial"
 * ou "Carregar etapa N".
 */
export function chaveDoRascunho(tarefa: TarefaDoJogo, modo: ModoDeJogo): string {
    const base = `hello:codigo:${tarefa.id}:v${tarefa.versao}`;
    return modo === 'normal' ? base : `${base}:${modo}`;
}

/** O rascunho maior que isso não vai para o navegador (o código fica só na página): o armazenamento é pequeno e não é lixeira. */
export const LIMITE_DO_RASCUNHO = 20000;

/** A hora em que o rascunho foi guardado fica ao lado dele, na mesma chave com este sufixo. */
const SUFIXO_DA_HORA = ':em';

function lerRascunho(tarefa: TarefaDoJogo, modo: ModoDeJogo): string {
    try {
        return window.localStorage.getItem(chaveDoRascunho(tarefa, modo)) ?? tarefa.code;
    } catch {
        return tarefa.code;
    }
}

/** Há um rascunho guardado, diferente do código inicial? Devolve a hora em que foi guardado (null se não se sabe). */
export interface RascunhoRetomado {
    em: number | null;
}

function lerRetomado(tarefa: TarefaDoJogo, modo: ModoDeJogo): RascunhoRetomado | null {
    try {
        const chave = chaveDoRascunho(tarefa, modo);
        const guardado = window.localStorage.getItem(chave);
        if (guardado === null || guardado === tarefa.code) return null;
        const hora = Number(window.localStorage.getItem(chave + SUFIXO_DA_HORA));
        return { em: Number.isFinite(hora) && hora > 0 ? hora : null };
    } catch {
        return null;
    }
}

function guardarRascunho(tarefa: TarefaDoJogo, modo: ModoDeJogo, codigo: string): void {
    try {
        const chave = chaveDoRascunho(tarefa, modo);
        if (codigo === tarefa.code || codigo.length > LIMITE_DO_RASCUNHO) {
            window.localStorage.removeItem(chave);
            window.localStorage.removeItem(chave + SUFIXO_DA_HORA);
        } else {
            window.localStorage.setItem(chave, codigo);
            window.localStorage.setItem(chave + SUFIXO_DA_HORA, String(Date.now()));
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
    /** O rascunho guardado neste navegador que voltou para o editor ao abrir a tarefa (null = nada a avisar). */
    rascunhoRetomado: RascunhoRetomado | null;
    /** "Descartar" na faixa do rascunho: volta ao código inicial. */
    descartarRascunho: () => void;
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
    /** A etapa em que o jogador estava quando enviou a resposta que está à vista (null = não se sabe). */
    etapaDoEnvio: number | null;
    /** A última execução no navegador desta tarefa (fases da versão 2): saída do console, erro do código, desafio. */
    local: SaidaDeExecucao | null;
    enviando: boolean;
    /** Segundos até o limite de envios liberar; 0 quando livre. */
    espera: number;
    executar: () => Promise<void>;
    /** Difícil: a etapa não tem mais tentativas. Executar fica desligado até trocar de modo. */
    semTentativas: boolean;
    dicas: ResumoDePistas;
    pistaErro: string | null;
    liberarPista: () => Promise<void>;
    docAberto: boolean;
    setDocAberto: (a: boolean) => void;
    /** O modo que vale agora nesta tarefa (decidido no servidor). */
    modo: ModoDeJogo;
    /** A preferência do jogador: o que o seletor mostra e vale nas próximas tarefas. */
    preferencia: ModoDeJogo;
    /** O conteúdo de dificuldade desta tarefa (passos, glossário, desafio extra). */
    dificuldade: DificuldadeDaTarefa | null;
    /** A etapa em andamento e se ela já foi iniciada (modo travado). */
    etapaAtual: number;
    travado: boolean;
    trocarModo: (modo: ModoDeJogo) => Promise<void>;
    modoErro: string | null;
    solucao: SolucaoComentada | null;
    solucaoErro: string | null;
    verSolucao: () => Promise<void>;
    /** Depois de vencer uma etapa, o código inicial da próxima só entra quando o jogador pede. */
    etapaNova: number | null;
    carregarEtapa: () => void;
}

/** O estado do jogo na página da fase: tarefa atual, código de cada tarefa, envio, progresso e pistas. */
export function useJogo(fase: FaseDoJogo, inicial: ProgressoDoJogador | null, dif?: DificuldadeDaFase | null): Jogo {
    const [indice, setIndice] = useState(() => tarefaInicial(fase, inicial));
    const [codigos, setCodigos] = useState<Record<string, string>>({});
    const [progresso, setProgresso] = useState<Record<string, ProgressoDaTarefa>>(inicial?.tarefas ?? {});
    const [respostas, setRespostas] = useState<Record<string, RespostaDaTentativa>>({});
    const [envio, setEnvio] = useState<SituacaoDoEnvio>({ tipo: 'ocioso' });
    const [etapasDoEnvio, setEtapasDoEnvio] = useState<Record<string, number | null>>({});
    const [locais, setLocais] = useState<Record<string, SaidaDeExecucao>>({});
    const [espera, setEspera] = useState(0);
    const [pistaErro, setPistaErro] = useState<string | null>(null);
    const [docAberto, setDocAberto] = useState(false);
    const [passosAoVivo, setPassosAoVivo] = useState<PassoDoAgente[]>([]);
    const [modoErro, setModoErro] = useState<string | null>(null);
    const [solucoes, setSolucoes] = useState<Record<string, SolucaoComentada>>({});
    const [solucaoErro, setSolucaoErro] = useState<string | null>(null);
    // A mesma chave volta a ser usada se o envio falhou por rede com o mesmo código: sem tentativa dobrada.
    const pendente = useRef<{ tarefa: string; codigo: string; chave: string } | null>(null);
    const ocupado = useRef(false);
    // "Carregar etapa N": quando a página nova chegar, o código inicial dela entra no editor.
    const querCarregar = useRef(false);

    // O servidor manda de novo o progresso depois de uma troca de modo: ele é a verdade.
    useEffect(() => {
        setProgresso(inicial?.tarefas ?? {});
    }, [inicial]);

    const tarefa = fase.tarefas[indice];
    const preferencia = modoValido(dif?.modo);
    const modo = modoValido(progresso[tarefa.id]?.modo ?? dif?.tarefas[tarefa.id]?.modo);
    const chave = chaveDoRascunho(tarefa, modo);

    const codigo = codigos[chave] ?? lerRascunho(tarefa, modo);

    // A faixa "Retomei seu rascunho" vale uma vez por tarefa e modo, na hora em que a página os abre.
    const [faixas, setFaixas] = useState<Record<string, RascunhoRetomado | null>>({});
    useEffect(() => {
        setFaixas((a) => (chave in a ? a : { ...a, [chave]: lerRetomado(tarefa, modo) }));
        // Só a chave diz qual tarefa e modo estão à vista.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chave]);

    // O que já foi executado: sair com código que ninguém rodou pede confirmação (o rascunho fica guardado de qualquer jeito).
    const executados = useRef<Record<string, string>>({});
    const naoExecutado = useRef(false);
    naoExecutado.current = codigo !== tarefa.code && executados.current[chave] !== codigo;
    useEffect(() => {
        const aviso = 'Você alterou o código e ainda não o executou. Sair mesmo assim? O rascunho fica guardado neste navegador.';
        const aoFechar = (e: BeforeUnloadEvent) => {
            if (!naoExecutado.current) return;
            e.preventDefault();
            e.returnValue = '';
        };
        window.addEventListener('beforeunload', aoFechar);
        // Navegação de dentro da página (Sair, viagem, menu): só as que mudam de endereço pedem confirmação.
        const soltar = router.on?.('before', (e) => {
            const visita = e.detail.visit;
            if (!naoExecutado.current || visita.url.pathname === window.location.pathname) return;
            return window.confirm(aviso);
        });
        return () => {
            window.removeEventListener('beforeunload', aoFechar);
            soltar?.();
        };
    }, []);

    const setCodigo = useCallback(
        (c: string) => {
            setCodigos((atual) => ({ ...atual, [chave]: c }));
            guardarRascunho(tarefa, modo, c);
        },
        [tarefa, modo, chave],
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
            setModoErro(null);
            setSolucaoErro(null);
            setDocAberto(false);
        },
        [fase.tarefas.length],
    );

    const progressoDe = useCallback((id: string): ProgressoDaTarefa => progresso[id] ?? { concluida: false, etapas: 0, dicas: SEM_DICAS }, [progresso]);

    const atual = progresso[tarefa.id];
    const semTentativas = modo === 'dificil' && !atual?.concluida && (atual?.tentativas?.restantes ?? 1) <= 0;

    const executar = useCallback(async () => {
        if (ocupado.current || espera > 0 || semTentativas) return;
        ocupado.current = true;
        const etapaNoEnvio = progresso[tarefa.id]?.etapa ?? null;
        executados.current[chave] = codigo;
        setFaixas((a) => (a[chave] ? { ...a, [chave]: null } : a));
        setDocAberto(false);
        setPistaErro(null);
        setEnvio({ tipo: 'enviando' });
        setPassosAoVivo([]);
        const reaproveita = pendente.current && pendente.current.tarefa === tarefa.id && pendente.current.codigo === codigo;
        const chaveDoEnvio = reaproveita && pendente.current ? pendente.current.chave : novaChave();
        pendente.current = { tarefa: tarefa.id, codigo, chave: chaveDoEnvio };
        try {
            // Fases da versão 2 (JavaScript): o navegador roda os casos num Worker e manda só o resultado.
            let extra: Record<string, unknown> | undefined;
            if (configDaFase(fase.numero)?.noNavegador) {
                const casos = await pedirCasos(tarefa.id).catch((e: unknown) => {
                    throw new FalhaDeApi('servidor', e instanceof FalhaDeCasos ? e.message : 'Não foi possível carregar os testes.');
                });
                const config = configDaFase(fase.numero);
                const saida = config?.executor ? await executarNoNavegador(config.executor, codigo, casos) : await executarNoWorker({ codigo, casos: casos.casos, testes: casos.testes, restricoes: casos.restricoes, tempoMs: casos.tempo_ms });
                setLocais((a) => ({ ...a, [tarefa.id]: saida }));
                // O motor nem rodou (por exemplo, o PHP em WebAssembly não foi instalado no servidor): nada foi testado, então
                // nada é enviado e a tentativa não conta, nem no Difícil.
                if (saida.indisponivel) throw new FalhaDeApi('indisponivel', saida.indisponivel);
                extra = { ...paraEnviar(casos, saida) };
            }
            const r = await enviarTentativa(tarefa.id, codigo, chaveDoEnvio, fase.numero === 6 ? (p) => setPassosAoVivo((a) => [...a, p]) : undefined, extra);
            pendente.current = null;
            setRespostas((a) => ({ ...a, [tarefa.id]: r }));
            setEtapasDoEnvio((a) => ({ ...a, [tarefa.id]: etapaNoEnvio }));
            setProgresso((a) => {
                const antes = a[tarefa.id] ?? { concluida: false, etapas: 0, dicas: SEM_DICAS };
                return {
                    ...a,
                    [tarefa.id]: {
                        ...antes,
                        // O servidor manda o estado do modo (tentativas, ajuda, pontos, etapa): vale o dele.
                        ...(r.estado ?? {}),
                        concluida: antes.concluida || r.concluida,
                        etapas: r.concluida ? r.etapas_total : Math.max(antes.etapas, r.etapas_concluidas),
                        dicas: r.estado?.dicas ?? { ...antes.dicas, tentativas: antes.dicas.tentativas + 1 },
                    },
                };
            });
            setEnvio({ tipo: 'pronto', resposta: r });
        } catch (e) {
            const falha = e instanceof FalhaDeApi ? e : new FalhaDeApi('servidor', 'Algo deu errado. Tente de novo.');
            // Só rede mantém a chave; resposta do servidor (mesmo de erro) fecha aquele envio.
            if (falha.tipo !== 'rede') pendente.current = null;
            if (falha.tipo === 'limite' && falha.esperar) setEspera(falha.esperar);
            // Tentativas esgotadas: o servidor sabe quantas sobraram; busca o estado de novo.
            if (falha.tipo === 'sem_tentativas') router.reload?.({ only: ['progresso', 'dificuldade'] });
            setEnvio({ tipo: 'falha', falha });
        } finally {
            ocupado.current = false;
        }
    }, [codigo, espera, fase.numero, tarefa.id, semTentativas, chave, progresso]);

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

    useEffect(() => {
        if (querCarregar.current) {
            querCarregar.current = false;
            setCodigo(tarefa.code);
        }
        // Só quando o código inicial servido muda (a página nova chegou).
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tarefa.code]);

    const trocarModo = useCallback(
        async (novo: ModoDeJogo) => {
            setModoErro(null);
            try {
                await escolherModo(novo, tarefa.id);
                // O servidor refaz a página no modo novo (código inicial, guia, testes).
                router.reload?.({ only: ['fase', 'progresso', 'dificuldade'] });
            } catch (e) {
                setModoErro(e instanceof FalhaDeApi ? e.message : 'Não foi possível trocar de modo.');
            }
        },
        [tarefa.id],
    );

    const verSolucao = useCallback(async () => {
        setSolucaoErro(null);
        try {
            const r = await pedirSolucao(tarefa.id);
            setSolucoes((a) => ({ ...a, [tarefa.id]: r }));
            setProgresso((a) => ({ ...a, [tarefa.id]: { ...(a[tarefa.id] ?? { concluida: false, etapas: 0, dicas: SEM_DICAS }), com_ajuda: true } }));
        } catch (e) {
            setSolucaoErro(e instanceof FalhaDeApi ? e.message : 'Não foi possível abrir a solução comentada.');
        }
    }, [tarefa.id]);

    const etapaAtual = progresso[tarefa.id]?.etapa ?? 1;
    const etapaDoCodigo = inicial?.tarefas[tarefa.id]?.etapa ?? etapaAtual;
    const etapaNova = modo !== 'normal' && !progresso[tarefa.id]?.concluida && etapaAtual > etapaDoCodigo ? etapaAtual : null;

    const concluidas = useMemo(() => fase.tarefas.filter((t) => progresso[t.id]?.concluida).length, [fase.tarefas, progresso]);

    return {
        tarefa,
        indice,
        codigo,
        setCodigo,
        voltarAoInicial: () => setCodigo(tarefa.code),
        rascunhoRetomado: faixas[chave] ?? null,
        descartarRascunho: () => {
            setCodigo(tarefa.code);
            setFaixas((a) => ({ ...a, [chave]: null }));
        },
        modo,
        preferencia,
        dificuldade: dif?.tarefas[tarefa.id] ?? null,
        etapaAtual,
        travado: progresso[tarefa.id]?.travado === true,
        trocarModo,
        modoErro,
        solucao: solucoes[tarefa.id] ?? null,
        solucaoErro,
        verSolucao,
        etapaNova,
        carregarEtapa: () => {
            querCarregar.current = true;
            router.reload?.({ only: ['fase', 'progresso', 'dificuldade'] });
        },
        irPara,
        proximaTarefa: () => irPara(indice + 1),
        progressoDe,
        totalDeTarefas: fase.tarefas.length,
        concluidas,
        faseConcluida: concluidas === fase.tarefas.length,
        resposta: respostas[tarefa.id] ?? null,
        etapaDoEnvio: etapasDoEnvio[tarefa.id] ?? null,
        passosAoVivo,
        envio,
        local: locais[tarefa.id] ?? null,
        enviando: envio.tipo === 'enviando',
        espera,
        executar,
        semTentativas,
        dicas: progressoDe(tarefa.id).dicas,
        pistaErro,
        liberarPista,
        docAberto,
        setDocAberto,
    };
}
