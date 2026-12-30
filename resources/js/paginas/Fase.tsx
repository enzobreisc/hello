import { Head, router, usePage } from '@inertiajs/react';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';

import Layout from '../componentes/Layout';
import '../escritorio/ponte.css';

import { ContextoDoEscritorioReact } from '../escritorio/contexto';
import { temEscritorio } from '../escritorio/registro';
import type { EscritorioDoServidor } from '../escritorio/tipos';
import { configDaFase } from '../fase/epocas';
import { carregarCanal } from '../canais/registro';
import LayoutAssembly from '../fase/LayoutAssembly';
import LayoutIa from '../fase/LayoutIa';
import LayoutSql from '../fase/LayoutSql';
import AvisoDaMesa from '../fase/mesa/AvisoDaMesa';
import { ContextoDaMesa } from '../fase/mesa/contexto';
import MesaDaEra from '../fase/mesa/MesaDaEra';
import type { MesaDoServidor } from '../fase/mesa/tipos';
import { useMesa } from '../fase/mesa/useMesa';
import { useFocoAoFechar, useSaida } from '../fase/mesa/useSaida';
import { useJogo } from '../fase/useJogo';
import type { DificuldadeDaFase, FaseDoJogo, LimitesDaFase, ProgressoDoJogador, PropsCompartilhadas } from '../tipos';

interface Props {
    fase: FaseDoJogo;
    /** Null quando ainda não há jogador (visitante que não entrou). */
    progresso: ProgressoDoJogador | null;
    limites: LimitesDaFase;
    /** O modo de cada tarefa e o conteúdo dele. Ausente = tudo no Normal. */
    dificuldade?: DificuldadeDaFase | null;
    /** A mesa do dev: o que já chegou das conversas (null se a fase não tem mensagens). */
    mesa?: MesaDoServidor | null;
    /** '/viagem/N' (viagem ou ponte) ou '/final'. */
    proxima: string;
    /** O escritório da época (versão 2), só com o flag HELLO_ESCRITORIO ligado. Nulo = a fase de sempre. */
    escritorio?: EscritorioDoServidor | null;
}

// O escritório é uma camada opcional: o motor e a arte descem só quando a fase abre com o flag ligado.
const Escritorio = lazy(() => import('../escritorio/Escritorio'));

type Local = 'escritorio' | 'editor';
const CHAVE_DO_LOCAL = 'hello:escritorio:local';

/** Onde o jogador estava da última vez. Quem nunca escolheu entra pelo escritório. */
function lerLocal(): Local {
    try {
        return window.localStorage.getItem(CHAVE_DO_LOCAL) === 'editor' ? 'editor' : 'escritorio';
    } catch {
        return 'escritorio';
    }
}

// As fases da versão 2 (C, PHP e JavaScript) rodam no navegador e trazem o executor junto: ficam num pacote próprio.
const LayoutC = lazy(() => import('../fase/LayoutC'));
const LayoutPhp = lazy(() => import('../fase/LayoutPhp'));
const LayoutJs = lazy(() => import('../fase/LayoutJs'));

const LAYOUTS = { 1: LayoutAssembly, 2: LayoutC, 3: LayoutPhp, 4: LayoutSql, 5: LayoutJs, 6: LayoutIa } as const;

export default function Fase({ fase, progresso, proxima, dificuldade, mesa, escritorio }: Props) {
    const config = configDaFase(fase.numero);
    const Tela = LAYOUTS[fase.numero as keyof typeof LAYOUTS];
    const { jogador } = usePage<PropsCompartilhadas>().props;

    // Fases da versão 2 (C e PHP) ainda não têm tela jogável.
    if (!config || !Tela || fase.tarefas.length === 0) {
        return (
            <Layout epoca>
                <Head title={`Fase ${fase.numero}`} />
                <h1>{fase.arquivo}</h1>
                <p className="suave">Esta fase ainda não tem tela jogável.</p>
            </Layout>
        );
    }

    return <FaseJogavel fase={fase} progresso={progresso} proxima={proxima} Tela={Tela} logado={jogador !== null} dificuldade={dificuldade ?? null} mesa={mesa ?? null} nomeDoPerfil={jogador?.nome ?? null} escritorio={escritorio ?? null} />;
}

function FaseJogavel({ fase, progresso, proxima, Tela, logado, dificuldade, mesa: daMesa, nomeDoPerfil, escritorio }: { escritorio: EscritorioDoServidor | null; fase: FaseDoJogo; progresso: ProgressoDoJogador | null; proxima: string; Tela: (typeof LAYOUTS)[keyof typeof LAYOUTS]; logado: boolean; dificuldade: DificuldadeDaFase | null; mesa: MesaDoServidor | null; nomeDoPerfil: string | null }) {
    const jogo = useJogo(fase, progresso, dificuldade);
    const config = configDaFase(fase.numero)!;
    const mesa = useMesa(daMesa, fase.numero, jogo.tarefa.id, jogo.resposta, nomeDoPerfil);
    const { montada, saindo } = useSaida(mesa.temMesa && mesa.aberta);
    // Na saída a mesa mostra o último quadro aberto, e não o estado já fechado.
    const ultimaAberta = useRef(mesa);
    if (mesa.aberta) ultimaAberta.current = mesa;
    const erasDaMesa = mesa.eras.join(',');
    // Tarefa concluída: o botão da mesa leva à próxima, em vez de voltar ao código que já passou.
    const seguinte = jogo.progressoDe(jogo.tarefa.id).concluida && jogo.indice < jogo.totalDeTarefas - 1 ? fase.tarefas[jogo.indice + 1] : null;
    useFocoAoFechar(montada);

    // O escritório (camada opcional) e o editor são a mesma página: trocar de um para o outro não recarrega nada, e o
    // código do jogador não se perde (o editor continua montado, só escondido).
    const comEscritorio = escritorio !== null && temEscritorio(escritorio.ano);
    const [local, setLocal] = useState<Local>(() => (comEscritorio ? lerLocal() : 'editor'));
    const noEscritorio = comEscritorio && local === 'escritorio';
    const escolher = useCallback((novo: Local) => {
        setLocal(novo);
        try {
            window.localStorage.setItem(CHAVE_DO_LOCAL, novo);
        } catch {
            // Sem armazenamento: vale só nesta visita.
        }
    }, []);
    const trocou = useRef(false);
    const palco = useRef<HTMLDivElement>(null);
    const codigo = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!comEscritorio) return;
        // A primeira renderização não rouba o foco; as trocas levam o foco ao lugar novo.
        if (trocou.current) (noEscritorio ? palco.current : codigo.current)?.focus({ preventScroll: true });
        trocou.current = true;
    }, [noEscritorio, comEscritorio]);
    const irAoEscritorio = useCallback(() => escolher('escritorio'), [escolher]);
    const contextoDoEscritorio = comEscritorio ? { irAoEscritorio } : null;

    // Os canais das épocas desta fase começam a descer já, antes da mesa pedir.
    useEffect(() => {
        erasDaMesa.split(',').forEach((e) => void carregarCanal(Number(e)));
    }, [erasDaMesa]);

    return (
        <ContextoDaMesa.Provider value={mesa.temConversa ? mesa : null}>
            <ContextoDoEscritorioReact.Provider value={contextoDoEscritorio}>
                <Head title={`Fase ${fase.numero} · ${fase.linguagem}`} />
                {/* Com a mesa aberta, o código fica parado por baixo: nada dele recebe foco nem leitor de tela. */}
                <div ref={codigo} tabIndex={comEscritorio ? -1 : undefined} hidden={noEscritorio} inert={mesa.aberta && mesa.temMesa} className={comEscritorio ? 'fase-codigo' : undefined}>
                    <Suspense fallback={<div className="fase" data-epoca={config.epoca} aria-busy="true" />}>
                        <Tela fase={fase} jogo={jogo} config={config} proxima={proxima} logado={logado} />
                    </Suspense>
                </div>
                {noEscritorio && escritorio && (
                    <div ref={palco} tabIndex={-1} className="fase-escritorio" inert={mesa.aberta && mesa.temMesa}>
                        <Suspense fallback={<div className="fase" data-epoca={config.epoca} aria-busy="true" />}>
                            <Escritorio
                                conteudo={escritorio}
                                fase={fase}
                                jogo={jogo}
                                mesa={mesa}
                                arquivo={config.arquivo}
                                logado={logado}
                                destinoDaPorta={proxima === '/final' ? 'o final' : (configDaFase(fase.numero + 1)?.epoca ?? 'a próxima época')}
                                ativo={noEscritorio}
                                aoIrAoCodigo={() => escolher('editor')}
                                aoAtravessar={() => router.visit(proxima)}
                                aoAbrirPasseio={(tarefa) => router.visit(`/passeio/${tarefa}`)}
                            />
                        </Suspense>
                    </div>
                )}
                {comEscritorio && !noEscritorio && (
                    <button type="button" className="escritorio-voltar" onClick={irAoEscritorio}>
                        Voltar ao escritório
                    </button>
                )}
                {montada && <MesaDaEra mesa={saindo ? ultimaAberta.current : mesa} saindo={saindo} proxima={seguinte ? { titulo: seguinte.nome, ir: jogo.proximaTarefa } : null} emCaixa={noEscritorio ? { irParaATarefa: () => escolher('editor') } : null} />}
                {mesa.temMesa && !mesa.aberta && !saindo && !noEscritorio && <AvisoDaMesa mesa={mesa} />}
            </ContextoDoEscritorioReact.Provider>
        </ContextoDaMesa.Provider>
    );
}
