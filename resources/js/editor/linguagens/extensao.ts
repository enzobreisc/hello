import { EditorSelection, Prec, StateField } from '@codemirror/state';
import type { Extension, Text } from '@codemirror/state';
import { Decoration, EditorView, keymap } from '@codemirror/view';
import type { DecorationSet } from '@codemirror/view';

import { RECUO } from '../indentacao';
import { escanear } from './escaner';
import type { LinguagemDeChaves, PedacoDeCodigo } from './escaner';

/**
 * Tudo o que o editor ganha com C, PHP ou JavaScript: cores, recuo ao dar Enter, `}` que volta à margem,
 * fechamento automático de aspas e parênteses e o destaque do par do parêntese sob o cursor.
 * Este arquivo é carregado sob demanda (`carregarLinguagem`): quem edita Assembly ou SQL não baixa nada disto.
 */

const ABRE = '([{';
const FECHA = ')]}';
const ASPAS = ['"', "'"];
const TETO_DE_TEXTO = 200_000;

interface Analise {
    pedacos: PedacoDeCodigo[];
    /** 1 onde o caractere está dentro de texto, comentário ou diretiva: parêntese ali não faz par. */
    ignorados: Uint8Array;
}

function analisar(linguagem: LinguagemDeChaves, doc: Text): Analise {
    if (doc.length > TETO_DE_TEXTO) {
        return { pedacos: [], ignorados: new Uint8Array(0) };
    }
    const texto = doc.toString();
    const pedacos = escanear(linguagem, texto);
    const ignorados = new Uint8Array(texto.length);
    for (const p of pedacos) {
        if (p.classe === 'comentario' || p.classe === 'texto' || p.classe === 'preproc') {
            ignorados.fill(1, p.de, Math.min(p.ate, texto.length));
        }
    }
    return { pedacos, ignorados };
}

/** Acha o par do parêntese que está em `pos` (índice do próprio caractere). `null` se não houver. */
export function acharPar(texto: string, ignorados: Uint8Array, pos: number): number | null {
    const c = texto[pos];
    const abre = ABRE.indexOf(c);
    const fecha = FECHA.indexOf(c);
    if (abre < 0 && fecha < 0) return null;
    if (ignorados[pos] === 1) return null;
    const passo = abre >= 0 ? 1 : -1;
    const aberto = abre >= 0 ? c : ABRE[fecha];
    const fechado = abre >= 0 ? FECHA[abre] : c;
    let fundo = 0;
    for (let i = pos; i >= 0 && i < texto.length; i += passo) {
        if (ignorados[i] === 1) continue;
        if (texto[i] === aberto) fundo += passo;
        else if (texto[i] === fechado) fundo -= passo;
        if (fundo === 0) return i;
    }
    return null;
}

/** O abridor que o fechador digitado em `pos` vai fechar (procura para trás, sem contar o próprio). */
function abridorDoFechador(texto: string, ignorados: Uint8Array, pos: number, fechador: string): number | null {
    const abridor = ABRE[FECHA.indexOf(fechador)];
    let fundo = 1;
    for (let i = pos - 1; i >= 0; i--) {
        if (ignorados[i] === 1) continue;
        if (texto[i] === fechador) fundo++;
        else if (texto[i] === abridor && --fundo === 0) return i;
    }
    return null;
}

function margemDe(texto: string): string {
    return /^[ \t]*/.exec(texto)?.[0] ?? '';
}

/** Enter: mantém a margem da linha; um nível a mais depois de `{`, `(` ou `[`; e `{|}` vira três linhas. */
function enterComRecuo(view: EditorView): boolean {
    const mudanca = view.state.changeByRange((faixa) => {
        const doc = view.state.doc;
        const linha = doc.lineAt(faixa.from);
        const antes = doc.sliceString(linha.from, faixa.from);
        const margem = margemDe(antes);
        const ultimo = antes.trimEnd().slice(-1);
        const recua = ultimo !== '' && ABRE.includes(ultimo);
        if (recua && doc.sliceString(faixa.to, faixa.to + 1) === FECHA[ABRE.indexOf(ultimo)]) {
            const inserir = `\n${margem}${RECUO}\n${margem}`;
            return { changes: { from: faixa.from, to: faixa.to, insert: inserir }, range: EditorSelection.cursor(faixa.from + 1 + margem.length + RECUO.length) };
        }
        const inserir = `\n${margem}${recua ? RECUO : ''}`;
        return { changes: { from: faixa.from, to: faixa.to, insert: inserir }, range: EditorSelection.cursor(faixa.from + inserir.length) };
    });
    view.dispatch(mudanca, { scrollIntoView: true, userEvent: 'input' });
    return true;
}

/** Backspace entre `(` e `)` (ou entre aspas vazias) apaga os dois. */
function apagarPar(view: EditorView): boolean {
    const faixa = view.state.selection.main;
    if (!faixa.empty || faixa.from === 0) return false;
    const antes = view.state.doc.sliceString(faixa.from - 1, faixa.from);
    const depois = view.state.doc.sliceString(faixa.from, faixa.from + 1);
    const par = ABRE.includes(antes) ? FECHA[ABRE.indexOf(antes)] : ASPAS.includes(antes) || antes === '`' ? antes : '';
    if (par === '' || par !== depois) return false;
    view.dispatch({ changes: { from: faixa.from - 1, to: faixa.from + 1 }, userEvent: 'delete.backward' });
    return true;
}

function digitacao(linguagem: LinguagemDeChaves, campo: StateField<Analise>): Extension {
    const aspas = linguagem === 'js' ? [...ASPAS, '`'] : ASPAS;
    return EditorView.inputHandler.of((view, from, to, texto) => {
        if (texto.length !== 1) return false;
        const doc = view.state.doc;
        const proximo = doc.sliceString(to, to + 1);
        const anterior = from > 0 ? doc.sliceString(from - 1, from) : '';
        const analise = view.state.field(campo);
        const ehFechador = FECHA.includes(texto);
        const ehAspa = aspas.includes(texto);

        // O fechador digitado já está logo à frente: só passa por cima dele.
        if (from === to && proximo === texto && (ehFechador || ehAspa)) {
            // Aspa só é "a de fechar" se terminar um texto; a de abrir de um texto seguinte recebe outra aspa normal.
            const fechaTexto = ehFechador ? analise.ignorados[to] !== 1 : analise.pedacos.some((p) => p.classe === 'texto' && p.ate === to + 1 && p.de < to);
            if (fechaTexto) {
                view.dispatch({ selection: EditorSelection.cursor(to + 1), userEvent: 'input' });
                return true;
            }
        }

        // `}` no começo da linha volta à margem da linha do `{` que ele fecha.
        if (ehFechador && from === to) {
            const linha = doc.lineAt(from);
            const antes = doc.sliceString(linha.from, from);
            if (antes.length > 0 && /^[ \t]*$/.test(antes)) {
                const abridor = abridorDoFechador(doc.toString(), analise.ignorados, from, texto);
                if (abridor !== null) {
                    const margem = margemDe(doc.lineAt(abridor).text);
                    view.dispatch({
                        changes: { from: linha.from, to: from, insert: margem + texto },
                        selection: EditorSelection.cursor(linha.from + margem.length + 1),
                        userEvent: 'input',
                    });
                    return true;
                }
            }
            return false;
        }

        // Abrir: com seleção, envolve o trecho; sem ela, fecha sozinho quando é seguro.
        const ehAbridor = ABRE.includes(texto);
        if (!ehAbridor && !ehAspa) return false;
        const par = ehAbridor ? FECHA[ABRE.indexOf(texto)] : texto;
        if (from !== to) {
            const miolo = doc.sliceString(from, to);
            view.dispatch({ changes: { from, to, insert: texto + miolo + par }, selection: EditorSelection.range(from + 1, from + 1 + miolo.length), userEvent: 'input' });
            return true;
        }
        // Apóstrofo no meio de palavra, aspa dentro de texto ou comentário: sem par automático.
        if (ehAspa && (/\w/.test(anterior) || analise.ignorados[from] === 1 || analise.ignorados[from - 1] === 1)) return false;
        if (proximo !== '' && !/[\s)\]};,.:]/.test(proximo)) return false;
        view.dispatch({ changes: { from, insert: texto + par }, selection: EditorSelection.cursor(from + 1), userEvent: 'input' });
        return true;
    });
}

export default function extensaoDeCodigo(linguagem: LinguagemDeChaves): Extension {
    const campo = StateField.define<Analise>({
        create: (estado) => analisar(linguagem, estado.doc),
        update: (anterior, tr) => (tr.docChanged ? analisar(linguagem, tr.newDoc) : anterior),
    });

    const cores = EditorView.decorations.compute([campo], (estado): DecorationSet => {
        const { pedacos } = estado.field(campo);
        return Decoration.set(
            pedacos.map((p) => Decoration.mark({ class: `tok-${p.classe}` }).range(p.de, p.ate)),
            true,
        );
    });

    const pares = EditorView.decorations.compute([campo, 'selection'], (estado): DecorationSet => {
        const faixa = estado.selection.main;
        const { ignorados } = estado.field(campo);
        if (!faixa.empty || ignorados.length === 0) return Decoration.none;
        const texto = estado.doc.toString();
        // O parêntese depois do cursor tem preferência; senão, o que acabou de ser digitado.
        for (const pos of [faixa.head, faixa.head - 1]) {
            if (pos < 0 || pos >= texto.length || ignorados[pos] === 1 || !(ABRE.includes(texto[pos]) || FECHA.includes(texto[pos]))) continue;
            const par = acharPar(texto, ignorados, pos);
            if (par === null) return Decoration.set([Decoration.mark({ class: 'cm-par-sem' }).range(pos, pos + 1)]);
            return Decoration.set([pos, par].sort((a, b) => a - b).map((p) => Decoration.mark({ class: 'cm-par-par' }).range(p, p + 1)));
        }
        return Decoration.none;
    });

    return [
        campo,
        cores,
        pares,
        digitacao(linguagem, campo),
        Prec.high(
            keymap.of([
                { key: 'Enter', run: enterComRecuo },
                { key: 'Backspace', run: apagarPar },
            ]),
        ),
    ];
}
