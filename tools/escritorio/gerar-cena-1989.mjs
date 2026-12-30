#!/usr/bin/env node
// Converte a arte aprovada de docs/v2/telas/1989 em componentes React.
//
//   node tools/escritorio/gerar-cena-1989.mjs
//
// Entrada: cena.svg (a cena sem interface, estado "março, 2/5") e desktop-porta.html (dezembro, 5/5, porta aberta).
// As telas aprovadas não trazem uma folha de janeiro: a cena de 0 e 1 tarefa feita reaproveita a de março, e o que
// muda com o progresso (os cinco quadradinhos do cartaz e o contador da porta) vem de `feitas`.
// Saída: resources/js/escritorio/1989/Arte1989.tsx (GERADO: não edite à mão; mude a arte e rode de novo).
//
// O que o script faz de propósito (o mesmo de gerar-cena.mjs, o gerador do 1985):
//  - separa o dev (que o motor move) do resto do cenário;
//  - troca as peças que mudam com o progresso (cartaz, rádio, disquete, mesa da apuração e porta) por variantes;
//  - junta as listras da parede em um único `<path>` (menos nós SVG);
//  - acrescenta a etiqueta do Hello na tela do PC (o #16 do plano, que as telas aprovadas não desenharam);
//  - converte atributos para JSX. A arte não leva evento, script, foreignObject nem href: o contrato E9 confere.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const telas = `${raiz}/docs/v2/telas/1989`;
const ler = (f) => readFileSync(`${telas}/${f}`, 'utf8');

const dentroDoSvg = (s) => s.replace(/^[\s\S]*?<svg\b[^>]*>/, '').replace(/<\/svg>[\s\S]*$/, '').replace(/<title>[\s\S]*?<\/title>/, '');
const svgDoHtml = (f) => dentroDoSvg(ler(f).match(/<svg class="e1989-cena"[\s\S]*?<\/svg>/)[0]);

const base = dentroDoSvg(ler('cena.svg'));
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
    // Separa tags de texto: o texto escapa `>`, `{` e `}` (a arte tem "C>" na tela do PC).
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
        .replace(/ \/ \/>/g, ' />')
        .replace(/fontFamily="'IBM Plex Mono',ui-monospace,monospace"/g, 'fontFamily="IBM Plex Mono,monospace"');
}

// ---------- o dev sai da cena
const [da, db] = grupo(base, 'obj-dev');
const grupoDoDev = base.slice(da, db);
const internoDoDev = grupoDoDev.replace(/^<g id="obj-dev"\s*>/, '').replace(/<\/g>$/, '');

// ---------- listras da parede viram um path
function juntarListras(s) {
    const listras = [];
    let cor = '';
    const novo = s.replace(/<rect x="(\d+)" y="0" width="18" height="600" fill="(#[0-9A-Fa-f]{6})"\s*\/>/g, (m, x, c) => {
        listras.push(x);
        cor = c;
        return listras.length === 1 ? '@@LISTRAS@@' : '';
    });
    if (listras.length < 10) throw new Error('não achei as listras da parede');
    return novo.replace('@@LISTRAS@@', `<path d="${listras.map((x) => `M${x} 0h18v600h-18z`).join('')}" fill="${cor}" />`);
}

// ---------- as peças que variam
// Cartaz: os cinco quadradinhos viram uma expressão de `feitas` (verde = tarefa feita).
const QUADRADINHOS = /<rect x="(?:56|84|112|140|168)" y="238" width="22" height="14" fill="#(?:3E7D4A|F5F0E0)" rx="3" stroke="#2B2A25" stroke-width="3"\/>/g;
function cartaz(s) {
    const t = textoDe(s, 'obj-calendario').replace(/^<g id="obj-calendario"\s*>/, '<g>');
    if ((t.match(QUADRADINHOS) ?? []).length !== 5) throw new Error('o cartaz não tem 5 quadradinhos');
    return t.replace(QUADRADINHOS, '').replace(/<\/g>$/, '@@QUADRADINHOS@@</g>');
}
const quadradinhos = `{[56, 84, 112, 140, 168].map((x, i) => (
                <rect key={x} x={x} y={238} width={22} height={14} fill={i < feitas ? '#3E7D4A' : '#F5F0E0'} rx={3} stroke="#2B2A25" strokeWidth={3} />
            ))}`;

// Hello na tela do PC: o plano (#16) pede o ponto, as telas aprovadas não o desenharam.
const HELLO = '<rect x="692" y="384" width="52" height="18" fill="#00A8A8" rx="9"/><text x="718" y="397" font-family="\'IBM Plex Mono\',ui-monospace,monospace" font-size="11" font-weight="700" fill="#0000A8" text-anchor="middle" >Hello</text>';
function pc(s) {
    const t = textoDe(s, 'obj-pc-azul');
    return t.replace(/<\/g>$/, `${HELLO}</g>`).replace(/^<g id="obj-pc-azul"\s*>/, '<g>');
}

// A mesa da apuração ganha mais dois boletins em dezembro: é o que `dez` tem fora dos grupos de objeto.
const BOLETINS_DEZ = '<rect x="947" y="515" width="66" height="8" fill="#F5F0E0" rx="1"/><rect x="947" y="520" width="66" height="3" fill="#CFE3C8"/><rect x="952" y="508" width="66" height="8" fill="#F5F0E0" rx="1"/><rect x="952" y="513" width="66" height="3" fill="#CFE3C8"/>';
const ONDE_ENTRAM_OS_BOLETINS = '<rect x="1040" y="440" width="94" height="80" fill="#E6E0CD" rx="8"/>';
if (!dez.includes(BOLETINS_DEZ + ONDE_ENTRAM_OS_BOLETINS)) throw new Error('os boletins de dezembro não estão onde eu esperava');
if (!base.includes(ONDE_ENTRAM_OS_BOLETINS)) throw new Error('a mesa da apuração não está onde eu esperava');

const limpo = (s, id) => s.replace(new RegExp(`^<g id="${id}"\\s*>`), '<g>');
const porta = (s) => limpo(textoDe(s, 'obj-porta'), 'obj-porta').replace(/<text [^>]*><\/text>/g, '').replace(/>2\/5<\/text>/, '>@@FEITAS@@/5</text>');

// ---------- monta a cena
const VARIAVEIS = ['obj-calendario', 'obj-radio', 'obj-disquetes', 'obj-porta', 'obj-pc-azul'];
let sem = base;
const cortes = [grupo(sem, 'obj-dev'), ...VARIAVEIS.map((id) => grupo(sem, id))].sort((a, b) => b[0] - a[0]);
for (const [a, b] of cortes) {
    const id = sem.slice(a).match(/^<g id="([^"]+)"/)[1];
    sem = sem.slice(0, a) + `@@${id}@@` + sem.slice(b);
}
sem = juntarListras(sem);
sem = sem.replace(ONDE_ENTRAM_OS_BOLETINS, `@@BOLETINS@@${ONDE_ENTRAM_OS_BOLETINS}`);

const radioMar = limpo(textoDe(base, 'obj-radio'), 'obj-radio');
const radioDez = limpo(textoDe(dez, 'obj-radio'), 'obj-radio');
const disquetesMar = limpo(textoDe(base, 'obj-disquetes'), 'obj-disquetes');
const disquetesDez = limpo(textoDe(dez, 'obj-disquetes'), 'obj-disquetes');

const doJsx = (s) => jsx(s).replace('@@FEITAS@@', '{feitas}').replace('@@QUADRADINHOS@@', quadradinhos);
const ou = (dezTxt, marTxt) => `{epoca === 'dez' ? (${doJsx(dezTxt)}) : (${doJsx(marTxt)})}`;

let corpo = jsx(sem).replace('@@obj-dev@@', '');
corpo = corpo
    .replace('@@obj-calendario@@', doJsx(cartaz(base)))
    .replace('@@obj-radio@@', ou(radioDez, radioMar))
    .replace('@@obj-disquetes@@', ou(disquetesDez, disquetesMar))
    .replace('@@obj-porta@@', ou(porta(dez), porta(base)))
    .replace('@@obj-pc-azul@@', doJsx(pc(base)))
    .replace('@@BOLETINS@@', `{epoca === 'dez' && (<>${jsx(BOLETINS_DEZ)}</>)}`);
if (corpo.includes('@@')) throw new Error(`sobrou marca na arte: ${corpo.match(/@@[^@]*@@/)[0]}`);

// Os ids dos grupos de objeto não fazem sentido dentro do SVG decorativo (o botão é HTML): saem do DOM.
const semIds = (s) => s.replace(/<g id="obj-[a-z-]+"\s*>/g, '<g>');

const arquivo = `// GERADO por tools/escritorio/gerar-cena-1989.mjs a partir de docs/v2/telas/1989 (cena.svg e desktop-porta.html).
// Não edite à mão: mude a arte e rode o script de novo.
//
// É só desenho: nenhum evento, script, foreignObject nem endereço externo. Os objetos que o jogador toca são botões
// HTML por cima (motor/Cena.tsx), com a área de docs/escritorios/1989.json.

/** A cena tem três folhas: janeiro (0 e 1 tarefa feita), março (2 a 4) e dezembro (5 de 5, com a porta aberta). */
export type EpocaDoCenario = 'jan' | 'mar' | 'dez';

export function cenarioDe(feitas: number): EpocaDoCenario {
    return feitas >= 5 ? 'dez' : feitas >= 2 ? 'mar' : 'jan';
}

export function Cenario1989({ epoca, feitas }: { epoca: EpocaDoCenario; feitas: number }) {
    return (
        <>
            ${semIds(corpo)}
        </>
    );
}

/** O dev, de costas, na cadeira do PC. O motor o move por \`transform\`; a âncora (o chão sob a cadeira) fica em docs/escritorios/1989.json. */
export function Dev1989() {
    return (
        <>
            ${jsx(internoDoDev)}
        </>
    );
}
`;
writeFileSync(`${raiz}/resources/js/escritorio/1989/Arte1989.tsx`, arquivo);
const nos = (arquivo.match(/<(rect|circle|ellipse|path|text|g|line|polygon)\b/g) ?? []).length;
console.log(`Arte1989.tsx escrito (${(arquivo.length / 1024).toFixed(1)} KB, ${nos} tags no código, variantes das peças que mudam).`);
