import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { Annotation, Compartment, EditorState, RangeSetBuilder, StateEffect, StateField } from '@codemirror/state';
import type { Extension } from '@codemirror/state';
import { Decoration, EditorView, GutterMarker, drawSelection, gutter, highlightSpecialChars, keymap, lineNumbers } from '@codemirror/view';
import type { DecorationSet } from '@codemirror/view';
import { useEffect, useId, useRef } from 'react';

import { linhaTemRecuo, recuarLinhas, selecaoEmVariasLinhas } from './indentacao';
import { carregarLinguagem, ehLinguagemDeChaves } from './linguagens/carregar';
import { desemoldurar, emoldurar } from './moldura';
import { classeDeDiff, tokenizarAsm, tokenizarSql } from './realce';
import './editor.css';

/** `c`, `php` e `js` carregam o realce sob demanda; `asm` não tem cor; `sql` e `md` (diff) são leves e ficam aqui. */
export type LinguagemDoEditor = 'asm' | 'sql' | 'md' | 'c' | 'php' | 'js';

export interface EditorDeCodigoProps {
    valor: string;
    onChange: (valor: string) => void;
    /** Linha destacada, contando do zero; -1 ou fora do texto = nenhuma. */
    hl: number;
    linguagem: LinguagemDoEditor;
    /** Rótulo para leitor de tela. */
    rotulo: string;
    numeros?: boolean;
    somenteLeitura?: boolean;
    /** Ctrl/Cmd + Enter. */
    aoExecutar?: () => void;
    /** Muda quando a tarefa muda: recria o destaque na linha `hl` da tarefa nova. */
    chave?: string;
    /** Linha com erro (a do gutter, contando de 1): ganha uma marca no gutter e na linha. `null` = nenhuma. */
    linhaComErro?: number | null;
    /** Cada mudança desse valor devolve o foco ao editor (ex.: depois de rodar, para seguir digitando). */
    devolverFocoQuando?: unknown;
}

/** A troca de texto veio de fora (voltar ao código inicial): não é edição do jogador e não volta pelo `onChange`. */
const deFora = Annotation.define<boolean>();

const definirDestaque = StateEffect.define<number>();

/** A linha destacada acompanha o texto: quem digita acima dela não a desloca do código certo. */
const campoDeDestaque = StateField.define<number | null>({
    create: () => null,
    update(posicao, tr) {
        for (const e of tr.effects) {
            if (e.is(definirDestaque)) {
                return e.value < 0 ? null : e.value;
            }
        }
        return posicao === null ? null : tr.changes.mapPos(posicao, -1);
    },
});

const definirErro = StateEffect.define<number | null>();

const campoDeErro = StateField.define<number | null>({
    create: () => null,
    update(linha, tr) {
        for (const e of tr.effects) {
            if (e.is(definirErro)) return e.value;
        }
        // Quem edita depois do erro já não olha para a mesma linha: a marca some com a primeira edição.
        return tr.docChanged ? null : linha;
    },
});

class MarcaDeErro extends GutterMarker {
    toDOM() {
        const m = document.createElement('span');
        m.className = 'cm-marca-de-erro';
        m.textContent = '!';
        m.title = 'O montador parou nesta linha';
        return m;
    }
}
const MARCA = new MarcaDeErro();

const extensaoDeErro: Extension = [
    campoDeErro,
    EditorView.decorations.compute([campoDeErro], (estado) => {
        const n = estado.field(campoDeErro);
        if (n === null || n < 1 || n > estado.doc.lines) return Decoration.none;
        return Decoration.set([Decoration.line({ class: 'cm-linha-com-erro' }).range(estado.doc.line(n).from)]);
    }),
    gutter({
        class: 'cm-gutter-erro',
        lineMarker(view, bloco) {
            const n = view.state.field(campoDeErro);
            return n !== null && view.state.doc.lineAt(bloco.from).number === n ? MARCA : null;
        },
        lineMarkerChange: (u) => u.startState.field(campoDeErro) !== u.state.field(campoDeErro),
        initialSpacer: () => MARCA,
    }),
];

const decoracaoDestaque = EditorView.decorations.compute([campoDeDestaque], (estado) => {
    const pos = estado.field(campoDeDestaque);
    if (pos === null || pos > estado.doc.length) {
        return Decoration.none;
    }
    const linha = estado.doc.lineAt(pos);
    return Decoration.set([Decoration.line({ class: 'cm-linha-destacada' }).range(linha.from)]);
});

function pedeMenosMovimento(): boolean {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function linhaParaPosicao(doc: EditorState['doc'], hl: number): number {
    return hl >= 0 && hl < doc.lines ? doc.line(hl + 1).from : -1;
}

/**
 * O realce depende só do texto, não do que a tela mostra: a lista vem do documento inteiro (as tarefas têm poucas
 * dezenas de linhas). Montada pela janela visível, ela ficava vazia quando o editor abria escondido (aba do celular).
 */
function realce(linguagem: LinguagemDoEditor): Extension {
    if (ehLinguagemDeChaves(linguagem)) {
        return [];
    }
    const construir = (doc: EditorState['doc']): DecorationSet => {
        const b = new RangeSetBuilder<Decoration>();
        for (let n = 1; n <= doc.lines; n++) {
            const linha = doc.line(n);
            if (linguagem === 'md') {
                const d = classeDeDiff(linha.text);
                if (d) {
                    b.add(linha.from, linha.from, Decoration.line({ class: `cm-diff-${d}` }));
                }
            } else {
                for (const t of linguagem === 'asm' ? tokenizarAsm(linha.text) : tokenizarSql(linha.text)) {
                    b.add(linha.from + t.de, linha.from + t.ate, Decoration.mark({ class: `tok-${t.classe}` }));
                }
            }
        }
        return b.finish();
    };
    return StateField.define<DecorationSet>({
        create: (estado) => construir(estado.doc),
        update: (anterior, tr) => (tr.docChanged ? construir(tr.state.doc) : anterior),
        provide: (campo) => EditorView.decorations.from(campo),
    });
}

/**
 * Editor da fase (CodeMirror 6). Só o comportamento mora aqui; cores, fonte e moldura vêm do CSS
 * da época (variáveis `--ep-*` do contêiner `data-epoca`).
 */
export default function EditorDeCodigo({ valor, onChange, hl, linguagem, rotulo, numeros = false, somenteLeitura = false, aoExecutar, chave, linhaComErro = null, devolverFocoQuando }: EditorDeCodigoProps) {
    const raiz = useRef<HTMLDivElement>(null);
    const idDaDica = useId();
    const visao = useRef<EditorView | null>(null);
    // Assembly: a moldura do EDLIN fica fora do texto; o número da linha vira gutter e a moldura volta só na saída.
    const emMoldura = linguagem === 'asm';
    const aberto = emMoldura ? desemoldurar(valor) : { texto: valor, desvio: 0, arquivo: '' };
    const retorno = useRef({ onChange, aoExecutar, emMoldura, arquivo: aberto.arquivo });
    retorno.current = { onChange, aoExecutar, emMoldura, arquivo: emMoldura ? aberto.arquivo : retorno.current.arquivo };
    const linhaDoDestaque = hl - aberto.desvio;
    const edicao = useRef(new Compartment());
    const codigo = useRef(new Compartment());

    useEffect(() => {
        let soltarTab = false;
        const extensoes: Extension[] = [
            history(),
            highlightSpecialChars(),
            // Quem pediu menos movimento não vê o cursor piscar.
            drawSelection({ cursorBlinkRate: pedeMenosMovimento() ? 0 : 1200 }),
            campoDeDestaque,
            decoracaoDestaque,
            realce(linguagem),
            numeros || emMoldura ? lineNumbers() : [],
            emMoldura ? extensaoDeErro : [],
            // Assembly: o comentário que passa da largura quebra em vez de sumir na lateral (celular).
            emMoldura ? EditorView.lineWrapping : [],
            codigo.current.of([]),
            keymap.of([
                // A tela ensina Ctrl+Enter. No Mac, "Mod" é Cmd: as duas teclas executam.
                ...['Mod-Enter', 'Ctrl-Enter'].map((key) => ({
                    key,
                    preventDefault: true,
                    run: () => {
                        retorno.current.aoExecutar?.();
                        return true;
                    },
                })),
                {
                    // Esc libera o Tab para sair do editor (acessibilidade de teclado).
                    key: 'Escape',
                    run: () => {
                        soltarTab = true;
                        return true;
                    },
                },
                {
                    key: 'Tab',
                    run: (v) => {
                        if (soltarTab) {
                            soltarTab = false;
                            return false;
                        }
                        if (selecaoEmVariasLinhas(v) && recuarLinhas(v, 1)) {
                            return true;
                        }
                        v.dispatch(v.state.replaceSelection('    '));
                        return true;
                    },
                },
                {
                    // Em todas as linguagens: com recuo na linha o Shift-Tab desindenta; sem recuo ele sai do editor, como em qualquer campo.
                    key: 'Shift-Tab',
                    run: (v) => {
                        if (soltarTab) {
                            soltarTab = false;
                            return false;
                        }
                        return (selecaoEmVariasLinhas(v) || linhaTemRecuo(v)) && recuarLinhas(v, -1);
                    },
                },
                ...defaultKeymap,
                ...historyKeymap,
            ]),
            EditorView.updateListener.of((u) => {
                if (u.docChanged && !u.transactions.some((t) => t.annotation(deFora))) {
                    const texto = u.state.doc.toString();
                    retorno.current.onChange(retorno.current.emMoldura ? emoldurar(texto, retorno.current.arquivo) : texto);
                }
            }),
            EditorView.contentAttributes.of({
                'aria-label': rotulo,
                'aria-multiline': 'true',
                'aria-describedby': idDaDica,
                spellcheck: 'false',
                autocapitalize: 'off',
                autocorrect: 'off',
            }),
            edicao.current.of([EditorState.readOnly.of(somenteLeitura), EditorView.editable.of(!somenteLeitura)]),
        ];
        const estado = EditorState.create({ doc: aberto.texto, extensions: extensoes });
        const v = new EditorView({ state: estado, parent: raiz.current ?? undefined });
        v.dispatch({ effects: definirDestaque.of(linhaParaPosicao(v.state.doc, linhaDoDestaque)) });
        visao.current = v;
        // C, PHP e JavaScript: o pacote da linguagem chega depois, sem travar a abertura da fase.
        let vivo = true;
        if (ehLinguagemDeChaves(linguagem)) {
            void carregarLinguagem(linguagem).then(
                (ext) => {
                    if (vivo) v.dispatch({ effects: codigo.current.reconfigure(ext) });
                },
                () => {
                    // Sem o pacote o editor segue como texto simples: editar e executar não dependem das cores.
                },
            );
        }
        return () => {
            vivo = false;
            v.destroy();
            visao.current = null;
        };
        // Recria só quando a linguagem, os números ou a tarefa mudam; o texto entra pelo efeito abaixo.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [linguagem, numeros, chave]);

    // Texto vindo de fora (trocar de tarefa já recria; aqui é "voltar ao código inicial").
    useEffect(() => {
        const v = visao.current;
        if (v && v.state.doc.toString() !== aberto.texto) {
            v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: aberto.texto }, annotations: deFora.of(true) });
        }
    }, [valor]);

    useEffect(() => {
        const v = visao.current;
        if (v) {
            v.dispatch({ effects: definirDestaque.of(linhaParaPosicao(v.state.doc, linhaDoDestaque)) });
        }
    }, [linhaDoDestaque]);

    useEffect(() => {
        const v = visao.current;
        if (!emMoldura || !v) return;
        const levarAteALinha = () => {
            if (linhaComErro === null || linhaComErro < 1 || linhaComErro > v.state.doc.lines) return;
            v.dispatch({ effects: EditorView.scrollIntoView(v.state.doc.line(linhaComErro).from, { y: 'center' }) });
        };
        v.dispatch({ effects: definirErro.of(linhaComErro) });
        levarAteALinha();
        // No celular o editor está escondido enquanto o resultado aparece: ao voltar para ele, a linha é achada de novo.
        if (linhaComErro === null || typeof ResizeObserver === 'undefined' || !raiz.current) return;
        let larguraAntes = raiz.current.clientWidth;
        const olhar = new ResizeObserver(() => {
            const largura = raiz.current?.clientWidth ?? 0;
            if (larguraAntes === 0 && largura > 0) levarAteALinha();
            larguraAntes = largura;
        });
        olhar.observe(raiz.current);
        return () => olhar.disconnect();
    }, [linhaComErro, emMoldura]);

    // Depois de rodar (botão ou atalho) o foco volta para o código; no toque ele abriria o teclado sem o jogador pedir.
    useEffect(() => {
        if (devolverFocoQuando === undefined || devolverFocoQuando === null) return;
        if (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) return;
        visao.current?.focus();
    }, [devolverFocoQuando]);

    useEffect(() => {
        visao.current?.dispatch({
            effects: edicao.current.reconfigure([EditorState.readOnly.of(somenteLeitura), EditorView.editable.of(!somenteLeitura)]),
        });
    }, [somenteLeitura]);

    return (
        <>
            <div ref={raiz} className={`editor editor-${linguagem}`} data-testid="editor" />
            <span id={idDaDica} className="visualmente-oculto">
                {somenteLeitura ? 'Código somente para leitura.' : 'Tab insere espaços e Shift+Tab tira o recuo. Esc e depois Tab saem do editor. Ctrl+Enter executa.'}
            </span>
        </>
    );
}
