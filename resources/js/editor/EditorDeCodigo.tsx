import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { Compartment, EditorState, RangeSetBuilder, StateEffect, StateField } from '@codemirror/state';
import type { Extension } from '@codemirror/state';
import { Decoration, EditorView, ViewPlugin, drawSelection, highlightSpecialChars, keymap, lineNumbers } from '@codemirror/view';
import type { DecorationSet, ViewUpdate } from '@codemirror/view';
import { useEffect, useRef } from 'react';

import { classeDeDiff, tokenizarSql } from './realce';

export type LinguagemDoEditor = 'asm' | 'sql' | 'md';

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
}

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

const decoracaoDestaque = EditorView.decorations.compute([campoDeDestaque], (estado) => {
    const pos = estado.field(campoDeDestaque);
    if (pos === null || pos > estado.doc.length) {
        return Decoration.none;
    }
    const linha = estado.doc.lineAt(pos);
    return Decoration.set([Decoration.line({ class: 'cm-linha-destacada' }).range(linha.from)]);
});

function linhaParaPosicao(doc: EditorState['doc'], hl: number): number {
    return hl >= 0 && hl < doc.lines ? doc.line(hl + 1).from : -1;
}

function realce(linguagem: LinguagemDoEditor): Extension {
    if (linguagem === 'asm') {
        return [];
    }
    const construir = (view: EditorView): DecorationSet => {
        const b = new RangeSetBuilder<Decoration>();
        for (const { from, to } of view.visibleRanges) {
            let pos = from;
            while (pos <= to) {
                const linha = view.state.doc.lineAt(pos);
                if (linguagem === 'md') {
                    const d = classeDeDiff(linha.text);
                    if (d) {
                        b.add(linha.from, linha.from, Decoration.line({ class: `cm-diff-${d}` }));
                    }
                } else {
                    for (const t of tokenizarSql(linha.text)) {
                        b.add(linha.from + t.de, linha.from + t.ate, Decoration.mark({ class: `tok-${t.classe}` }));
                    }
                }
                pos = linha.to + 1;
            }
        }
        return b.finish();
    };
    return ViewPlugin.fromClass(
        class {
            decoracoes: DecorationSet;
            constructor(view: EditorView) {
                this.decoracoes = construir(view);
            }
            update(u: ViewUpdate) {
                if (u.docChanged || u.viewportChanged) {
                    this.decoracoes = construir(u.view);
                }
            }
        },
        { decorations: (v) => v.decoracoes },
    );
}

/**
 * Editor da fase (CodeMirror 6). Só o comportamento mora aqui; cores, fonte e moldura vêm do CSS
 * da época (variáveis `--ep-*` do contêiner `data-epoca`).
 */
export default function EditorDeCodigo({ valor, onChange, hl, linguagem, rotulo, numeros = false, somenteLeitura = false, aoExecutar, chave }: EditorDeCodigoProps) {
    const raiz = useRef<HTMLDivElement>(null);
    const visao = useRef<EditorView | null>(null);
    const retorno = useRef({ onChange, aoExecutar });
    retorno.current = { onChange, aoExecutar };
    const edicao = useRef(new Compartment());

    useEffect(() => {
        let soltarTab = false;
        const extensoes: Extension[] = [
            history(),
            highlightSpecialChars(),
            drawSelection(),
            campoDeDestaque,
            decoracaoDestaque,
            realce(linguagem),
            numeros ? lineNumbers() : [],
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
                        v.dispatch(v.state.replaceSelection('    '));
                        return true;
                    },
                },
                ...defaultKeymap,
                ...historyKeymap,
            ]),
            EditorView.updateListener.of((u) => {
                if (u.docChanged) {
                    retorno.current.onChange(u.state.doc.toString());
                }
            }),
            EditorView.contentAttributes.of({
                'aria-label': rotulo,
                'aria-multiline': 'true',
                spellcheck: 'false',
                autocapitalize: 'off',
                autocorrect: 'off',
            }),
            edicao.current.of([EditorState.readOnly.of(somenteLeitura), EditorView.editable.of(!somenteLeitura)]),
        ];
        const estado = EditorState.create({ doc: valor, extensions: extensoes });
        const v = new EditorView({ state: estado, parent: raiz.current ?? undefined });
        v.dispatch({ effects: definirDestaque.of(linhaParaPosicao(v.state.doc, hl)) });
        visao.current = v;
        return () => {
            v.destroy();
            visao.current = null;
        };
        // Recria só quando a linguagem, os números ou a tarefa mudam; o texto entra pelo efeito abaixo.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [linguagem, numeros, chave]);

    // Texto vindo de fora (trocar de tarefa já recria; aqui é "voltar ao código inicial").
    useEffect(() => {
        const v = visao.current;
        if (v && v.state.doc.toString() !== valor) {
            v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: valor } });
        }
    }, [valor]);

    useEffect(() => {
        const v = visao.current;
        if (v) {
            v.dispatch({ effects: definirDestaque.of(linhaParaPosicao(v.state.doc, hl)) });
        }
    }, [hl]);

    useEffect(() => {
        visao.current?.dispatch({
            effects: edicao.current.reconfigure([EditorState.readOnly.of(somenteLeitura), EditorView.editable.of(!somenteLeitura)]),
        });
    }, [somenteLeitura]);

    return <div ref={raiz} className={`editor editor-${linguagem}`} data-testid="editor" />;
}
