import './escritorio.css';

import { router } from '@inertiajs/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import BotaoSom from '../cutscenes/comum/BotaoSom';
import GuiaDaLinguagem from '../fase/GuiaDaLinguagem';
import { useCelular } from '../fase/mesa/celular';
import type { EstadoDaMesa } from '../fase/mesa/useMesa';
import type { Jogo } from '../fase/useJogo';
import { useReduzirMovimento } from '../tema/useReduzirMovimento';
import type { FaseDoJogo } from '../tipos';
import AquiPerto from './motor/AquiPerto';
import Cena from './motor/Cena';
import type { EstadoDeObjeto } from './motor/Cena';
import { falaDoNpc, falasDoSegredo, mensagemParaAbrir, naoLidasDoObjeto, nomeDeQuemEntrega, objetoDoCanalDoNpc, objetosVisiveis, ordenarPorProximidade, portaLiberada, resultadoDaTentativa, saidaDaTentativa, textoDoCalendario } from './motor/estado';
import type { ContextoDoEscritorio as ContextoDeEstado } from './motor/estado';
import Janela from './motor/Janela';
import { useMarcosDoEscritorio } from './motor/marcos';
import PasseioGuiado from './motor/PasseioGuiado';
import { useEscritorio } from './motor/useEscritorio';
import { usePacoteDoEscritorio } from './registro';
import SonsDoEscritorio from './sons/SonsDoEscritorio';
import type { EscritorioDoServidor, ObjetoDoEscritorio } from './tipos';

/** O que o escritório lê do jogo: o mínimo, para a cena e a lista nunca decidirem nada. */
export type JogoDoEscritorio = Pick<Jogo, 'tarefa' | 'indice' | 'totalDeTarefas' | 'etapaAtual' | 'progressoDe' | 'resposta' | 'modo' | 'dificuldade'>;
export type MesaDoEscritorio = Pick<EstadoDaMesa, 'daTarefa' | 'lidas' | 'abrirMesa' | 'aberta' | 'naoLidas' | 'temMesa' | 'nome'>;

export interface PropsDoEscritorio {
    conteudo: EscritorioDoServidor;
    fase: Pick<FaseDoJogo, 'numero' | 'tarefas'>;
    jogo: JogoDoEscritorio;
    mesa: MesaDoEscritorio;
    /** O nome do arquivo da fase ("hello.asm"), da barra de cima. */
    arquivo: string;
    logado: boolean;
    /** Para onde a porta leva: o texto do botão ("1989" ou "as lembranças"). */
    destinoDaPorta: string;
    /** Há mais de um lugar onde estar: o escritório está à vista agora (as teclas só valem então). */
    ativo?: boolean;
    aoIrAoCodigo: () => void;
    aoAtravessar: () => void;
}

type Janelas = { tipo: 'guia' | 'saida' | 'lembranca' | 'passeio' | 'passeio-guiado' | 'pordentro'; objeto: ObjetoDoEscritorio };

/** O bloco `segredo` da época tem um contador por fase; o objeto com falas próprias tem o seu. */
const CHAVE_DO_SEGREDO = (fase: number, proprio: string | null) => `hello:escritorio:segredo:${fase}${proprio ? `:${proprio}` : ''}`;

function contarVisitaDoSegredo(fase: number, proprio: string | null): number {
    try {
        const chave = CHAVE_DO_SEGREDO(fase, proprio);
        const n = Number(window.localStorage.getItem(chave) ?? '0') || 0;
        window.localStorage.setItem(chave, String(n + 1));
        return n;
    } catch {
        return 0;
    }
}

/** As teclas de atalho não valem enquanto o jogador digita (o editor, um campo, o nome na mesa). */
function digitando(alvo: EventTarget | null): boolean {
    const el = alvo as HTMLElement | null;
    if (!el || typeof el.closest !== 'function') return false;
    return el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.closest('.cm-editor') !== null;
}

/**
 * O escritório de uma época: a cena com o dev que anda, os objetos como botões, a lista "Aqui perto", a porta da
 * viagem e os atalhos. Lê o jogo e a mesa que a página já tem; abre os canais e as telas que já existem. Nada aqui
 * decide tarefa, etapa, pista nem ponto.
 */
export default function Escritorio({ conteudo, fase, jogo, mesa, arquivo, logado, destinoDaPorta, ativo = true, aoIrAoCodigo, aoAtravessar }: PropsDoEscritorio) {
    const reduzir = useReduzirMovimento();
    const celular = useCelular();
    const pacote = usePacoteDoEscritorio(conteudo.ano);
    const esc = useEscritorio(conteudo, reduzir);
    // Os objetos abertos vão ao servidor em lote (cosmético): só ids que ele aceita, sem bloquear nada.
    const marcar = useMarcosDoEscritorio(conteudo.fase, conteudo.marcaveis);

    const feitas = fase.tarefas.filter((t) => jogo.progressoDe(t.id).concluida).length;
    const total = fase.tarefas.length;
    const fechamentoLido = !mesa.temMesa || mesa.lidas.has(conteudo.porta.fechamento);
    const ctx: ContextoDeEstado = { conteudo, tarefaId: jogo.tarefa.id, mensagens: mesa.daTarefa, lidas: mesa.lidas, feitas, total, fechamentoLido };
    const liberada = portaLiberada(ctx);
    const ctxRef = useRef(ctx);
    ctxRef.current = ctx;
    const propsRef = useRef({ jogo, mesa, aoIrAoCodigo, aoAtravessar, logado });
    propsRef.current = { jogo, mesa, aoIrAoCodigo, aoAtravessar, logado };

    const visiveis = objetosVisiveis(ctx);
    const ordenados = useMemo(() => ordenarPorProximidade(visiveis, esc.grafo, esc.destino ?? esc.no), [visiveis, esc.grafo, esc.destino, esc.no]);

    const [selecionado, setSelecionado] = useState<string | null>(null);
    const [fala, setFala] = useState<{ quem: string | null; texto: string } | null>(null);
    const [janela, setJanela] = useState<Janelas | null>(null);
    const botoes = useRef(new Map<string, HTMLButtonElement>());
    const origem = useRef<string | null>(null);

    // Quem não abre janela nem mesa (segredo, porta, calendário, fala de NPC) fala na legenda; o leitor de tela ouve onde o
    // dev chegou (`chegada`) e a fala, e o foco do teclado vai para o objeto, como nas outras chegadas.
    const falar = useCallback(
        (quem: string | null, texto: string, objeto?: ObjetoDoEscritorio) => {
            setFala({ quem, texto });
            const dita = quem ? `${quem}: ${texto}` : texto;
            esc.anunciar(objeto ? `${objeto.chegada} ${dita}` : dita);
            if (objeto) botoes.current.get(objeto.id)?.focus({ preventScroll: true });
        },
        // `esc.anunciar` é o setState do hook: estável.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [],
    );

    // A fala some sozinha depois de um tempo (e com Esc).
    useEffect(() => {
        if (!fala) return;
        const t = window.setTimeout(() => setFala(null), 9000);
        return () => window.clearTimeout(t);
    }, [fala]);

    // ---- o que cada objeto mostra: não lidas, destaque e estado
    const estadoDoObjeto = (o: ObjetoDoEscritorio): EstadoDeObjeto => {
        const naoLidas = naoLidasDoObjeto(o, mesa.daTarefa, mesa.lidas);
        let estado: string | null = null;
        if (o.tipo === 'porta') estado = liberada ? 'Aberta' : feitas >= total ? 'Trancada, falta ler o fechamento' : `Trancada, ${feitas}/${total}`;
        if (o.tipo === 'calendario') estado = `${feitas} de ${total}`;
        return { naoLidas, destacado: naoLidas > 0, estado };
    };
    const estados: Record<string, EstadoDeObjeto> = {};
    ordenados.forEach((o, i) => {
        const e = estadoDoObjeto(o);
        estados[o.id] = { ...e, destacado: e.destacado || i < 3 };
    });

    // ---- executar o objeto (no que o dev chega)
    const abrirCanal = useCallback((o: ObjetoDoEscritorio): boolean => {
        const c = ctxRef.current;
        const m = mensagemParaAbrir(o, c.mensagens, c.lidas);
        if (!m) return false;
        propsRef.current.mesa.abrirMesa(m.id);
        return true;
    }, []);

    const executar = useCallback(
        (o: ObjetoDoEscritorio) => {
            const c = ctxRef.current;
            const p = propsRef.current;
            marcar(o.id);
            switch (o.tipo) {
                case 'editor':
                    p.aoIrAoCodigo();
                    return;
                case 'canal':
                    if (!abrirCanal(o)) falar(null, `${o.rotulo}: nada por aqui agora.`, o);
                    return;
                case 'npc': {
                    const npc = c.conteudo.npcs.find((n) => n.id === o.npc);
                    if (!npc) return;
                    const doCanal = objetoDoCanalDoNpc(c.conteudo, npc);
                    if (doCanal && naoLidasDoObjeto(doCanal, c.mensagens, c.lidas) > 0 && abrirCanal(doCanal)) return;
                    falar(npc.nome, falaDoNpc(npc, resultadoDaTentativa(p.jogo.resposta), false), o);
                    return;
                }
                case 'guia':
                    if (!p.logado) falar(null, 'Entre para abrir o guia da linguagem.', o);
                    else if (p.jogo.modo === 'dificil' || !p.jogo.dificuldade?.guia || !p.jogo.dificuldade.linguagem) falar(null, 'Neste modo a estante não tem guia: só você e o manual.', o);
                    else setJanela({ tipo: 'guia', objeto: o });
                    return;
                case 'saida':
                    setJanela({ tipo: 'saida', objeto: o });
                    return;
                case 'calendario':
                    falar(null, textoDoCalendario(c.conteudo, c.feitas, c.total), o);
                    return;
                case 'porta':
                    if (portaLiberada(c)) {
                        falar(null, c.conteudo.porta.aberta, o);
                        p.aoAtravessar();
                    } else if (c.feitas >= c.total) {
                        falar(null, c.conteudo.porta.sem_fechamento, o);
                    } else {
                        falar(null, `${c.conteudo.porta.trancada} ${c.feitas}/${c.total}.`, o);
                    }
                    return;
                case 'segredo': {
                    const falas = falasDoSegredo(c.conteudo, o);
                    falar(null, falas[contarVisitaDoSegredo(c.conteudo.fase, o.falas?.length ? o.id : null) % falas.length], o);
                    return;
                }
                case 'lembranca':
                    setJanela({ tipo: 'lembranca', objeto: o });
                    return;
                case 'passeio':
                    setJanela({ tipo: 'passeio', objeto: o });
                    return;
                case 'pordentro':
                    setJanela({ tipo: 'pordentro', objeto: o });
                    return;
            }
        },
        [abrirCanal, falar, marcar],
    );

    const ativar = useCallback(
        (o: ObjetoDoEscritorio) => {
            origem.current = o.id;
            setSelecionado(o.id);
            setFala(null);
            esc.irPara(o.para, { anuncio: o.chegada, aoChegar: () => executar(o) });
        },
        // `esc.irPara` muda quando o grafo ou o movimento mudam; o resto é estável.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [esc.irPara, executar],
    );

    // ---- foco volta ao objeto depois que a conversa (ou o quadro) fecha
    const estavaAberta = useRef(mesa.aberta);
    useEffect(() => {
        const fechou = estavaAberta.current && !mesa.aberta;
        estavaAberta.current = mesa.aberta;
        if (fechou && origem.current) {
            const id = origem.current;
            window.setTimeout(() => (botoes.current.get(id) ?? document.querySelector<HTMLElement>(`[data-lista="${id}"]`))?.focus({ preventScroll: true }), 0);
        }
    }, [mesa.aberta]);

    const fecharJanela = useCallback(() => {
        setJanela(null);
        const id = origem.current;
        if (id) window.setTimeout(() => botoes.current.get(id)?.focus({ preventScroll: true }), 0);
    }, []);

    // ---- a porta destrava: quem o JSON da época indica entrega a lembrança
    const estavaLiberada = useRef(liberada);
    const quemEntrega = nomeDeQuemEntrega(conteudo);
    useEffect(() => {
        if (liberada && !estavaLiberada.current) falar(quemEntrega, conteudo.lembranca.fala);
        estavaLiberada.current = liberada;
    }, [liberada, conteudo.lembranca.fala, quemEntrega, falar]);

    // ---- teclado: 1 a 9 vão ao objeto; Esc fecha a fala
    const livre = ativo && !mesa.aberta && janela === null;
    useEffect(() => {
        if (!ativo) return;
        const aoTecla = (e: KeyboardEvent) => {
            if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || digitando(e.target)) return;
            if (e.key === 'Escape') {
                if (fala) setFala(null);
                return;
            }
            if (!livre || !/^[1-9]$/.test(e.key)) return;
            const alvo = visiveis.find((o) => o.atalho === Number(e.key));
            if (alvo) {
                e.preventDefault();
                ativar(alvo);
            }
        };
        window.addEventListener('keydown', aoTecla);
        return () => window.removeEventListener('keydown', aoTecla);
    }, [ativo, livre, fala, visiveis, ativar]);

    if (!pacote) return <section className="esc esc-espera" aria-busy="true" aria-label={`${conteudo.titulo}, ${conteudo.ano}`} />;

    const rotuloDaCena = `${conteudo.titulo}, ${conteudo.ano}, ${feitas} de ${total} tarefas`;
    const epocaDoCenario = pacote.epocaDoCenario(feitas, liberada);
    const varianteDoDev = pacote.varianteDoDev?.(feitas, liberada);
    const [nome, extensao] = [arquivo.split('.')[0], arquivo.includes('.') ? arquivo.slice(arquivo.indexOf('.')) : ''];
    const naoLidasTotal = mesa.naoLidas;

    const saida = janela?.tipo === 'saida' ? saidaDaTentativa(jogo.resposta, jogo.tarefa.id, jogo.progressoDe(jogo.tarefa.id).dicas?.tentativas ?? null) : null;

    return (
        <section className="esc" data-epoca={conteudo.ano} data-celular={celular || undefined} aria-label={`Escritório, ${conteudo.ano}`}>
            <header className="esc-hud">
                <span className="esc-hud-epoca">{pacote.pilula}</span>
                <span className="esc-hud-arquivo">
                    {nome}
                    <b>{extensao}</b>
                </span>
                <span className="esc-hud-folga" />
                <span className="esc-hud-cal" role="img" aria-label={`Tarefas feitas: ${feitas} de ${total}`}>
                    <span aria-hidden="true">
                        <span className="esc-hud-rotulo">feitas </span>
                        {feitas}/{total}
                    </span>
                    {Array.from({ length: total }, (_, i) => (
                        <i key={i} className={i < feitas ? 'on' : ''} aria-hidden="true" />
                    ))}
                </span>
                <BotaoSom className="esc-hud-som" icone />
                {!celular && (
                    <button type="button" className="esc-botao esc-hud-codigo" onClick={aoIrAoCodigo}>
                        Ir direto ao código
                    </button>
                )}
            </header>

            <div className="esc-palco">
                <div className="esc-tarefa">
                    <small>
                        {jogo.tarefa.id} · tarefa {jogo.indice + 1} de {jogo.totalDeTarefas} · etapa {jogo.etapaAtual}
                    </small>
                    <b>{jogo.tarefa.nome}</b>
                </div>
                <Cena
                    conteudo={conteudo}
                    pacote={pacote}
                    epoca={epocaDoCenario}
                    variante={varianteDoDev}
                    jogador={mesa.nome}
                    feitas={feitas}
                    objetos={visiveis}
                    estados={estados}
                    devRef={esc.devRef}
                    devPonto={esc.grafo.pontos.get(esc.destino ?? esc.no) ?? esc.pos}
                    celular={celular}
                    reduzirMovimento={reduzir}
                    caminhando={esc.caminhando}
                    rotulo={rotuloDaCena}
                    selecionado={selecionado}
                    aoAtivar={ativar}
                    aoFocar={setSelecionado}
                    refDosObjetos={(id, el) => {
                        if (el) botoes.current.set(id, el);
                        else botoes.current.delete(id);
                    }}
                />
                <SonsDoEscritorio ano={conteudo.ano} naoLidas={mesa.naoLidas} liberada={liberada} ativo={ativo} />
                {fala && (
                    <div className="esc-legenda" aria-hidden="true">
                        {fala.quem && <div className="esc-legenda-quem">{fala.quem}</div>}
                        <p>{fala.texto}</p>
                    </div>
                )}
            </div>

            <div className="esc-embaixo">
                {liberada && (
                    <button type="button" className="esc-atravessar" onClick={aoAtravessar}>
                        <small>
                            {feitas}/{total} · fase fechada
                        </small>
                        <b>Atravessar a porta → {destinoDaPorta}</b>
                    </button>
                )}
                <AquiPerto
                    objetos={ordenados}
                    estados={estados}
                    selecionado={selecionado}
                    aoAtivar={ativar}
                />
                {celular && (
                    <div className="esc-barra">
                        <button type="button" className="esc-botao esc-barra-codigo" onClick={aoIrAoCodigo}>
                            Ir direto ao código
                        </button>
                        {mesa.temMesa && (
                            <button type="button" className="esc-botao esc-botao-sec" onClick={() => mesa.abrirMesa()}>
                                Mesa{naoLidasTotal > 0 ? ` · ${naoLidasTotal}` : ''}
                            </button>
                        )}
                    </div>
                )}
            </div>

            <div className="visualmente-oculto" role="status" aria-live="polite" aria-atomic="true">
                {esc.anuncio}
            </div>

            {janela?.tipo === 'guia' && jogo.dificuldade?.linguagem && (
                <Janela titulo={janela.objeto.rotulo} rotulo="guia" onFechar={fecharJanela} classe="esc-janela-larga">
                    <GuiaDaLinguagem linguagem={jogo.dificuldade.linguagem} tarefa={jogo.tarefa.id} abertoPorPadrao glossarioDaTarefa={jogo.dificuldade.facil?.glossario} />
                </Janela>
            )}
            {janela?.tipo === 'saida' && (
                <Janela titulo={janela.objeto.rotulo} rotulo={saida?.tentativa ? `tentativa ${saida.tentativa}` : 'saída'} onFechar={fecharJanela} classe="esc-janela-papel">
                    {saida ? (
                        <pre className="esc-formulario" aria-label="Saída da última execução">
                            {saida.linhas.join('\n')}
                        </pre>
                    ) : (
                        <p className="esc-vazio">O formulário está em branco. Monte e execute o programa no computador, e a saída sai aqui.</p>
                    )}
                </Janela>
            )}
            {janela?.tipo === 'lembranca' && (
                <Janela titulo={janela.objeto.rotulo} onFechar={fecharJanela} classe="esc-janela-folha">
                    <div className={conteudo.lembranca.formato === 'peca' ? 'esc-folha esc-peca' : 'esc-folha'} data-formato={conteudo.lembranca.formato}>
                        <p className="esc-folha-lado">{conteudo.lembranca.frente}</p>
                        {conteudo.lembranca.verso && <p className="esc-folha-lado esc-folha-verso">{conteudo.lembranca.verso}</p>}
                    </div>
                    <p className="esc-folha-fala">{conteudo.lembranca.fala}</p>
                </Janela>
            )}
            {janela?.tipo === 'passeio' && (
                <Janela titulo="Quer ver este programa pronto, explicado?" rotulo="Hello" onFechar={fecharJanela}>
                    <p>O Hello mostra o programa pronto, bloco a bloco, só para ler.</p>
                    <p className="esc-aviso-passeio">
                        <strong>0 ponto, fora do ranking.</strong> Abrir o Passeio marca esta tarefa como feita com ajuda: quando você a resolver, ela vale 0 ponto.
                    </p>
                    <div className="esc-janela-acoes">
                        <button type="button" className="esc-botao esc-botao-sec" onClick={fecharJanela}>
                            Agora não
                        </button>
                        <button type="button" className="esc-botao" onClick={() => setJanela({ tipo: 'passeio-guiado', objeto: janela.objeto })}>
                            Abrir o Passeio
                        </button>
                    </div>
                </Janela>
            )}
            {janela?.tipo === 'passeio-guiado' && (
                <Janela titulo="O Hello lê o programa com você" rotulo="Passeio" onFechar={fecharJanela} classe="esc-janela-passeio">
                    <PasseioGuiado
                        tarefa={jogo.tarefa.id}
                        aoFechar={fecharJanela}
                        aoTentar={() => {
                            setJanela(null);
                            aoIrAoCodigo();
                        }}
                    />
                </Janela>
            )}
            {janela?.tipo === 'pordentro' && (
                <Janela titulo={janela.objeto.rotulo} rotulo="por dentro" onFechar={fecharJanela}>
                    <p>A folha de segurança mostra cada proteção do jogo com o teste que a prova. Os números mostram o que o servidor mede, sem jogador nenhum.</p>
                    <div className="esc-janela-acoes">
                        <button type="button" className="esc-botao esc-botao-sec" onClick={() => router.visit('/status')}>
                            Ver os números
                        </button>
                        <button type="button" className="esc-botao" onClick={() => router.visit('/spec')}>
                            Ver a folha de segurança
                        </button>
                    </div>
                </Janela>
            )}
        </section>
    );
}
