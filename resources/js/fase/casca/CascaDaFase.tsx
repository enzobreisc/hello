import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { ReactNode } from 'react';

import type { PropsDoLayout } from '../Comum';
import DocDeAjuda from '../DocDeAjuda';
import AbasDoCelular from './AbasDoCelular';
import type { AbaDoCelular } from './AbasDoCelular';
import BarraDaFase from './BarraDaFase';
import BarraDoEditor, { ABA_DO_ARQUIVO } from './BarraDoEditor';
import type { AbaDoEditor } from './BarraDoEditor';
import BotaoExecutar from './BotaoExecutar';
import DivisoriaDoConsole, { lerAlturaGuardada } from './DivisoriaDoConsole';
import FaixaDoRascunho from './FaixaDoRascunho';
import ConsoleDeResultado, { ABA_DO_RESULTADO } from './ConsoleDeResultado';
import type { AbaDoConsole } from './ConsoleDeResultado';
import PainelDoPedido from './PainelDoPedido';
import { useCelular } from './useCelular';
import './casca.css';

export interface PropsDaCasca extends PropsDoLayout {
    /** Classe da época no elemento raiz (`fase-asm`, `fase-c`…): guarda o que é só daquela fase (doc, editor). */
    classeDaFase: string;
    /** O que aparece na aba do arquivo (o editor). Fica montado mesmo quando outra aba está à frente. */
    editor: ReactNode;
    /** Dica curta embaixo do editor (atalhos). */
    dicaDoEditor?: string;
    /** Abas do editor além do arquivo (Assembly: "Passo a passo"). O conteúdo só é montado com a aba à frente. */
    abasDoEditor?: AbaDoEditor[];
    /** Abas do console depois de "Resultado" (Assembly: "Saída" e "Registradores"). Omita a que a fase não tem. */
    abasDoConsole?: AbaDoConsole[];
    /** Título da moldura do manual ("MANUAL DO MONTADOR 1985"). */
    cabecalhoDoManual: string;
    /** Conteúdo próprio da fase no fim da coluna do pedido. */
    pedidoExtra?: ReactNode;
}

/**
 * A casca da página de fase ("IDE clássica, com Executar fixo"): a tela tem a altura da janela e a página nunca rola;
 * pedido, editor e console rolam cada um por dentro. No desktop os três ficam à vista; no celular (< 900 px) um deles
 * por vez, com três abas no rodapé e a barra do ▶ Executar fixa acima delas.
 *
 * A casca cuida de tudo que é igual em todas as épocas (barra, pedido, etapas, pistas, manual, executar, voltar ao
 * código inicial, resultado, modo, navegação). A fase entrega só o conteúdo, pelos slots acima.
 */
export default function CascaDaFase({ fase, jogo, config, proxima, logado, classeDaFase, editor, dicaDoEditor, abasDoEditor = [], abasDoConsole = [], cabecalhoDoManual, pedidoExtra }: PropsDaCasca) {
    const { tarefa } = jogo;
    const celular = useCelular();
    const [abaCelular, setAbaCelular] = useState<AbaDoCelular>('pedido');
    const [abaDoEditor, setAbaDoEditor] = useState(ABA_DO_ARQUIVO);
    const [abaDoConsole, setAbaDoConsole] = useState(ABA_DO_RESULTADO);
    const [pistasAbertas, setPistasAbertas] = useState(false);
    const liberadas = jogo.dicas.liberadas.length;
    const centro = useRef<HTMLDivElement>(null);
    const [alturaDoConsole, setAlturaDoConsole] = useState<number | null>(lerAlturaGuardada);

    // A página nunca rola: a casca trava o documento enquanto está na tela.
    useEffect(() => {
        document.documentElement.classList.add('casca-ativa');
        return () => document.documentElement.classList.remove('casca-ativa');
    }, []);

    // Tarefa nova: volta ao arquivo e ao resultado, e as pistas já liberadas ficam à vista.
    useEffect(() => {
        setAbaDoEditor(ABA_DO_ARQUIVO);
        setAbaDoConsole(ABA_DO_RESULTADO);
    }, [tarefa.id]);
    useEffect(() => setPistasAbertas(liberadas > 0), [tarefa.id, liberadas]);

    // Uma aba extra que sumiu ou foi desligada (o passo a passo antigo, depois de um envio novo) devolve ao arquivo.
    const extraAtiva = abasDoEditor.find((a) => a.id === abaDoEditor);
    const abaEfetiva = abaDoEditor === ABA_DO_ARQUIVO || (extraAtiva && !extraAtiva.desabilitada) ? abaDoEditor : ABA_DO_ARQUIVO;
    const consoleEfetivo = abaDoConsole === ABA_DO_RESULTADO || abasDoConsole.some((a) => a.id === abaDoConsole) ? abaDoConsole : ABA_DO_RESULTADO;

    // Executar (botão ou Ctrl+Enter) e qualquer falha de envio levam ao resultado; no celular, à aba Resultado.
    const envio = jogo.envio;
    useEffect(() => {
        if (envio.tipo !== 'enviando' && envio.tipo !== 'falha') return;
        setAbaDoConsole(ABA_DO_RESULTADO);
        if (celular) setAbaCelular('resultado');
    }, [envio, celular]);

    const passoAPasso = abasDoEditor.find((a) => !a.desabilitada);
    const verPassoAPasso = () => {
        if (!passoAPasso) return;
        setAbaDoEditor(passoAPasso.id);
        setAbaCelular('codigo');
    };

    const executar = <BotaoExecutar jogo={jogo} config={config} logado={logado} classe="casca-executar-grande" />;
    const painel = (id: AbaDoCelular) => (celular ? { role: 'tabpanel' as const, 'aria-labelledby': `aba-celular-${id}`, hidden: abaCelular !== id } : {});

    return (
        <div className={`fase casca ${classeDaFase}`} data-epoca={config.epoca} data-celular={celular ? 'sim' : 'nao'}>
            <BarraDaFase fase={fase} jogo={jogo} config={config} celular={celular} />

            <main className="casca-corpo">
                <section id="casca-painel-pedido" className="casca-pedido" aria-label="Pedido" tabIndex={0} {...painel('pedido')}>
                    <PainelDoPedido jogo={jogo} config={config} logado={logado} pistasAbertas={pistasAbertas} onPistas={setPistasAbertas} extra={pedidoExtra} />
                </section>

                <div ref={centro} className="casca-centro" style={alturaDoConsole === null ? undefined : ({ '--console-h': `${alturaDoConsole}px` } as CSSProperties)}>
                    <section id="casca-painel-codigo" className="casca-editor" aria-label="Editor" {...painel('codigo')}>
                        <BarraDoEditor
                            arquivo={config.arquivo}
                            abas={abasDoEditor}
                            ativa={abaEfetiva}
                            onEscolher={setAbaDoEditor}
                            codigoMudou={jogo.codigo !== tarefa.code}
                            onVoltar={jogo.voltarAoInicial}
                            executar={celular ? undefined : executar}
                        />
                        <FaixaDoRascunho rascunho={jogo.rascunhoRetomado} onDescartar={jogo.descartarRascunho} />
                        <div className="casca-tela">
                            <div id={`casca-editor-${ABA_DO_ARQUIVO}`} role="tabpanel" aria-labelledby={`aba-editor-${ABA_DO_ARQUIVO}`} hidden={abaEfetiva !== ABA_DO_ARQUIVO} className="casca-tela-corpo casca-tela-arquivo">
                                {editor}
                                {dicaDoEditor && !celular && <p className="casca-dica suave">{dicaDoEditor}</p>}
                            </div>
                            {abasDoEditor.map((a) => (
                                <div key={a.id} id={`casca-editor-${a.id}`} role="tabpanel" aria-labelledby={`aba-editor-${a.id}`} hidden={abaEfetiva !== a.id} className="casca-tela-corpo" tabIndex={0}>
                                    {abaEfetiva === a.id && a.conteudo}
                                </div>
                            ))}
                        </div>
                    </section>

                    {!celular && <DivisoriaDoConsole centro={centro} onAltura={setAlturaDoConsole} />}

                    <section id="casca-painel-resultado" className="casca-console" aria-label="Console" {...painel('resultado')}>
                        <ConsoleDeResultado
                            jogo={jogo}
                            config={config}
                            proxima={proxima}
                            logado={logado}
                            abas={abasDoConsole}
                            ativa={consoleEfetivo}
                            onEscolher={setAbaDoConsole}
                            onPedirPista={
                                celular
                                    ? () => {
                                          setPistasAbertas(true);
                                          setAbaCelular('pedido');
                                      }
                                    : undefined
                            }
                            onVerPassoAPasso={celular && passoAPasso ? verPassoAPasso : undefined}
                        />
                    </section>
                </div>
            </main>

            {celular && (
                <>
                    {/* Na aba Pedido não há código à vista: o botão fica fora, para ninguém executar sem querer. */}
                    {abaCelular !== 'pedido' && <div className="casca-executar-fixo">{executar}</div>}
                    <AbasDoCelular ativa={abaCelular} onEscolher={setAbaCelular} />
                </>
            )}

            {jogo.docAberto && (
                <DocDeAjuda titulo={tarefa.dt} texto={tarefa.db} exemplo={tarefa.de} cabecalho={cabecalhoDoManual} rotuloFechar={config.rotuloFecharDoc} onFechar={() => jogo.setDocAberto(false)} />
            )}
        </div>
    );
}
