#!/usr/bin/env node
// Converte a arte aprovada de docs/v2/telas/1985 em componentes React.
//
//   node tools/escritorio/gerar-cena.mjs
//
// Entrada: cena.svg (a cena sem interface, estado "março, 2/5") e as duas variantes que as telas aprovadas mostram
// (desktop-conversa.html = janeiro, desktop-porta.html = dezembro, 5/5).
// Saída: resources/js/escritorio/1985/Arte1985.tsx (GERADO: não edite à mão; mude a arte e rode de novo).
//
// O que o script faz de propósito:
//  - separa o dev (que o motor move) do resto do cenário;
//  - troca as peças que mudam com o progresso (calendário, tela do XT, impressora, janela e porta) por três variantes;
//  - junta os ladrilhos do piso em dois `<path>` (menos nós SVG);
//  - converte atributos para JSX. A arte não leva evento, script, foreignObject nem href: o contrato E9 confere.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const telas = `${raiz}/docs/v2/telas/1985`;
const ler = (f) => readFileSync(`${telas}/${f}`, 'utf8');

const dentroDoSvg = (s) => s.replace(/^[\s\S]*?<svg\b[^>]*>/, '').replace(/<\/svg>[\s\S]*$/, '').replace(/<title>[\s\S]*?<\/title>/, '');
const svgDoHtml = (f) => dentroDoSvg(ler(f).match(/<svg class="e1985-cena"[\s\S]*?<\/svg>/)[0]);

const base = dentroDoSvg(ler('cena.svg'));
const jan = svgDoHtml('desktop-conversa.html');
const dez = svgDoHtml('desktop-porta.html');

/** Acha `<g id="x"...>...</g>` com a profundidade certa. Devolve [inicio, fim) no texto. */
function grupo(s, id) {
    const i = s.indexOf(`<g id="${id}"`);
    if (i < 0) throw new Error(`grupo ${id} não existe`);
    let prof = 0;
    for (const m of s.slice(i).matchAll(/<g\b|<\/g>/g)) {
        prof += m[0] === '<g' ? 1 : -1;
        if (prof === 0) return [i, i + m.index + m[0].length];
    }
    throw new Error(`grupo ${id} não fecha`);
}
const textoDe = (s, id) => {
    const [a, b] = grupo(s, id);
    return s.slice(a, b);
};

// ---------- JSX
const camel = (n) => n.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
function jsx(s) {
    // Separa tags de texto: o texto escapa `>`, `{` e `}` (a arte tem "A>_" na tela do XT).
    return s
        .split(/(<[^<>]+>)/)
        .map((parte) => {
            if (!parte.startsWith('<')) return parte.replace(/>/g, '&gt;').replace(/\{/g, '&#123;').replace(/\}/g, '&#125;');
            const m = parte.match(/^<(\/?)([A-Za-z][\w]*)([\s\S]*?)(\/?)>$/);
            if (!m) throw new Error(`tag estranha: ${parte.slice(0, 60)}`);
            const [, fecha, tag, attrs, auto] = m;
            if (fecha) return `</${tag}>`;
            return `<${tag}${attrs.replace(/\s([a-z][\w-]*)=/g, (a, n) => ` ${camel(n)}=`).replace(/\s+$/, '')}${auto ? ' /' : ''}>`;
        })
        .join('')
        .replace(/ \/ \/>/g, ' />');
}

// ---------- o dev sai da cena
const [da, db] = grupo(base, 'dev');
const grupoDoDev = base.slice(da, db);
const internoDoDev = grupoDoDev.replace(/^<g id="dev"\s*>/, '').replace(/<\/g>$/, '');

// ---------- ladrilhos do piso viram dois paths
function juntarPiso(s) {
    const por = new Map();
    let primeiro = -1;
    const novo = s.replace(/<rect x="(-?\d+(?:\.\d+)?)" y="(\d+)" width="96" height="44" fill="(#[0-9A-Fa-f]{6})"\s*\/>/g, (m, x, y, cor, pos) => {
        if (primeiro < 0) primeiro = pos;
        por.set(cor, `${por.get(cor) ?? ''}M${x} ${y}h96v44h-96z`);
        return '@@PISO@@';
    });
    let n = 0;
    return novo.replace(/@@PISO@@/g, () => (n++ === 0 ? [...por].map(([cor, d]) => `<path d="${d}" fill="${cor}" />`).join('') : ''));
}

// ---------- as peças que variam
const VARIAVEIS = ['obj-calendario', 'obj-janela', 'obj-xt', 'obj-matricial', 'obj-porta'];
const variantes = {
    'obj-calendario': { jan: textoDe(jan, 'obj-calendario'), mar: textoDe(base, 'obj-calendario'), dez: textoDe(dez, 'obj-calendario') },
    'obj-janela': { jan: textoDe(base, 'obj-janela'), mar: textoDe(base, 'obj-janela'), dez: textoDe(dez, 'obj-janela') },
    'obj-xt': { jan: textoDe(jan, 'obj-xt'), mar: textoDe(base, 'obj-xt'), dez: textoDe(dez, 'obj-xt') },
    'obj-matricial': { jan: textoDe(jan, 'obj-matricial'), mar: textoDe(base, 'obj-matricial'), dez: textoDe(dez, 'obj-matricial') },
    'obj-porta': { jan: textoDe(base, 'obj-porta'), mar: textoDe(base, 'obj-porta'), dez: textoDe(dez, 'obj-porta') },
};

// A etiqueta da porta traz o contador baked ("2/5"): vira expressão (depois do JSX, que escaparia a chave).
const comContador = (s) => s.replace(/>2\/5<\/text>/, '>{feitas}/5</text>');

let sem = base;
const cortes = [grupo(sem, 'dev'), ...VARIAVEIS.map((id) => grupo(sem, id))].sort((a, b) => b[0] - a[0]);
const marcas = {};
for (const [a, b] of cortes) {
    const id = sem.slice(a).match(/^<g id="([^"]+)"/)[1];
    marcas[id] = `@@${id}@@`;
    sem = sem.slice(0, a) + `@@${id}@@` + sem.slice(b);
}
sem = juntarPiso(sem);

function jsxDaVariante(id, estado) {
    const t = jsx(variantes[id][estado].replace(/^<g id="[^"]+"\s*>/, `<g id="${id}">`));
    return id === 'obj-porta' ? comContador(t) : t;
}

let corpo = jsx(sem).replace('@@dev@@', '');
for (const id of VARIAVEIS) {
    const expr = `{epoca === 'dez' ? (${jsxDaVariante(id, 'dez')}) : epoca === 'jan' ? (${jsxDaVariante(id, 'jan')}) : (${jsxDaVariante(id, 'mar')})}`;
    corpo = corpo.replace(`@@${id}@@`, expr);
}
if (corpo.includes('@@')) throw new Error('sobrou marca na arte');

// Os ids dos grupos de objeto não fazem sentido dentro do SVG decorativo (o botão é HTML): saem do DOM.
const semIds = (s) => s.replace(/<g id="obj-[a-z-]+">/g, '<g>').replace(/<g id="obj-[a-z-]+"\s*>/g, '<g>');

const arquivo = `// GERADO por tools/escritorio/gerar-cena.mjs a partir de docs/v2/telas/1985 (cena.svg, desktop-conversa.html e
// desktop-porta.html). Não edite à mão: mude a arte e rode o script de novo.
//
// É só desenho: nenhum evento, script, foreignObject nem endereço externo. Os objetos que o jogador toca são botões
// HTML por cima (motor/Cena.tsx), com a área de docs/escritorios/1985.json.

/** O calendário tem três folhas: janeiro (0 e 1 tarefa feita), março (2 a 4) e dezembro (5 de 5, com a porta aberta). */
export type EpocaDoCenario = 'jan' | 'mar' | 'dez';

export function cenarioDe(feitas: number): EpocaDoCenario {
    return feitas >= 5 ? 'dez' : feitas >= 2 ? 'mar' : 'jan';
}

export function Cenario1985({ epoca, feitas }: { epoca: EpocaDoCenario; feitas: number }) {
    return (
        <>
            ${semIds(corpo)}
        </>
    );
}

/** O dev, de costas, na cadeira do XT. O motor o move por \`transform\`; a âncora (o chão sob a cadeira) fica em docs/escritorios/1985.json. */
export function Dev1985() {
    return (
        <>
            ${jsx(internoDoDev)}
        </>
    );
}
`;
writeFileSync(`${raiz}/resources/js/escritorio/1985/Arte1985.tsx`, arquivo);
const nos = (arquivo.match(/<(rect|circle|ellipse|path|text|g|line|polygon)\b/g) ?? []).length;
console.log(`Arte1985.tsx escrito (${(arquivo.length / 1024).toFixed(1)} KB, ${nos} tags no código, 3 variantes das peças que mudam).`);
