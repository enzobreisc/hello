#!/usr/bin/env node
// Converte a arte aprovada de docs/v2/telas/2026 em componentes React.
//
//   node tools/escritorio/gerar-cena-2026.mjs
//
// Entrada: cena.svg (a cena sem interface, estado "2/5, 17:51", que vira a variante `mar`) e desktop-porta.html (5/5, 18:28,
// a variante `dez`). Não há tela aprovada para 0 ou 1 tarefa feita: a variante `jan` sai da `mar` só com o relógio das 17:40.
// Saída: resources/js/escritorio/2026/Arte2026.tsx (GERADO: não edite à mão; mude a arte e rode de novo).
//
// O que o script faz de propósito (mesmo espírito do gerar-cena.mjs de 1985):
//  - separa o dev (que o motor move) do resto do cenário;
//  - troca por variantes as peças que mudam com o progresso (relógio, Painel, frota, porta, janela, quadro de incidentes,
//    balão do Hello e os três NPCs com a plaquinha de cada um, que saem no 5/5);
//  - abre a parede de lembranças em cinco molduras: cada uma só se enche no 5/5 e só se o jogador ganhou aquela lembrança;
//  - acrescenta o balão de mensagem do Otávio em cima do celular (ele só existe por ali).
// A arte não leva evento, script, foreignObject nem href: o contrato (contrato.test.tsx) confere.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const telas = `${raiz}/docs/v2/telas/2026`;
const ler = (f) => readFileSync(`${telas}/${f}`, 'utf8');

const dentroDoSvg = (s) => s.replace(/^[\s\S]*?<svg\b[^>]*>/, '').replace(/<\/svg>[\s\S]*$/, '').replace(/<title>[\s\S]*?<\/title>/, '');
const svgDoHtml = (f) => dentroDoSvg(ler(f).match(/<svg[^>]*class="e2026-cena"[\s\S]*?<\/svg>/)[0]);

const mar = dentroDoSvg(ler('cena.svg'));
const dez = svgDoHtml('desktop-porta.html');

/** Acha `<g id="x"...>...</g>` com a profundidade certa. Devolve [inicio, fim) no texto. */
function grupo(s, id) {
    const i = s.indexOf(`<g id="${id}"`);
    if (i < 0) return null;
    let prof = 0;
    for (const m of s.slice(i).matchAll(/<g\b|<\/g>/g)) {
        prof += m[0] === '<g' ? 1 : -1;
        if (prof === 0) return [i, i + m.index + m[0].length];
    }
    throw new Error(`grupo ${id} não fecha`);
}
const NPCS = ['obj-tania', 'obj-caio', 'obj-neide'];
/** O texto do grupo; para os NPCs, junto com a plaquinha com o nome que vem logo depois (um `rect` e um `text`). */
function pedaco(s, id) {
    const g = grupo(s, id);
    if (!g) return null;
    let fim = g[1];
    if (NPCS.includes(id)) {
        const p = s.slice(fim).match(/^<rect [^>]*\/><text [^>]*>[^<]*<\/text>/);
        if (!p) throw new Error(`${id}: plaquinha não encontrada`);
        fim += p[0].length;
    }
    return { a: g[0], b: fim, texto: s.slice(g[0], fim) };
}
const ids = (s) => [...s.matchAll(/<g id="([a-z-]+)"/g)].map((m) => m[1]);

// ---------- JSX
const camel = (n) => n.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
function jsx(s) {
    if (/\sstyle=/.test(s)) throw new Error('a arte não pode ter style inline');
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
const norm = (s) => s.replace(/\s+/g, ' ').trim();

// ---------- o dev sai da cena (de `mar`; no `dez` o mesmo desenho está em outro lugar)
const dMar = grupo(mar, 'dev');
const grupoDoDev = mar.slice(dMar[0], dMar[1]);
const origemDoDev = grupoDoDev.match(/^<g id="dev" transform="translate\((\d+) (\d+)\)/);
const internoDoDev = grupoDoDev.replace(/^<g id="dev"[^>]*>/, '').replace(/<\/g>$/, '');
const dDez = grupo(dez, 'dev');
if (norm(dez.slice(dDez[0], dDez[1]).replace(/^<g id="dev"[^>]*>/, '')) !== norm(grupoDoDev.replace(/^<g id="dev"[^>]*>/, ''))) throw new Error('o dev de dez é outro desenho');

// ---------- a parede de lembranças: moldura fixa + cinco molduras que se enchem
const grupoDeLembrancas = (s) => {
    const [a, b] = grupo(s, 'obj-lembrancas');
    const t = s.slice(a, b);
    const abre = t.match(/^<g id="obj-lembrancas"([^>]*)>/);
    let resto = t.slice(abre[0].length, -'</g>'.length);
    const slots = [];
    // cada moldura é um `<g transform="translate(x 14)">` de primeiro nível dentro da parede
    for (let i = 0; i < 5; i++) {
        const j = resto.indexOf('<g transform="translate(');
        let prof = 0;
        let fim = -1;
        for (const m of resto.slice(j).matchAll(/<g\b|<\/g>/g)) {
            prof += m[0] === '<g' ? 1 : -1;
            if (prof === 0) {
                fim = j + m.index + m[0].length;
                break;
            }
        }
        slots.push(resto.slice(j, fim));
        resto = resto.slice(0, j) + '@@SLOT@@' + resto.slice(fim);
    }
    return { transform: abre[1], moldura: resto.replace(/@@SLOT@@/g, ''), slots };
};
const lMar = grupoDeLembrancas(mar);
const lDez = grupoDeLembrancas(dez);
// A moldura da parede: a de `mar`, mais o contorno âmbar que o 5/5 acende (a diferença de `dez`).
const contorno = lDez.moldura.replace(lMar.moldura, '');
if (!/^<rect [^>]*stroke="#FFB23E"[^>]*\/>$/.test(contorno)) throw new Error('a parede de dez mudou além do contorno âmbar');

// ---------- as peças que variam
const idsMar = ids(mar).filter((i) => i !== 'dev' && i !== 'obj-lembrancas');
const idsDez = ids(dez).filter((i) => i !== 'dev' && i !== 'obj-lembrancas');
const todos = [...new Set([...idsMar, ...idsDez])];
const variaveis = todos.filter((id) => norm(pedaco(mar, id)?.texto ?? '') !== norm(pedaco(dez, id)?.texto ?? ''));
const doGrupoSo = (id) => !variaveis.includes(id);

/** `jan` é a `mar` com o relógio das 17:40: não há tela aprovada para 0 ou 1 tarefa feita. */
const paraJan = (id, t) => (id === 'obj-relogio' ? t.replace('>17:51<', '>17:40<') : t);
if (!pedaco(mar, 'obj-relogio').texto.includes('>17:51<')) throw new Error('o relógio de mar não diz 17:51');
// A etiqueta da porta traz o contador baked ("2/5"): vira expressão (depois do JSX, que escaparia a chave).
const comContador = (s) => s.replace(/>2\/5<\/text>/, '>{feitas}/5</text>');

// O balão do Otávio: ele só existe pelo celular. Entra depois do celular, em todas as variantes.
const BALAO_DO_OTAVIO =
    '<g id="obj-otavio-balao"><path d="M936 502L932 512L946 502z" fill="#FF8A7A" stroke="#101218" stroke-width="3" stroke-linejoin="round"/><rect x="924" y="470" width="44" height="32" rx="10" fill="#FF8A7A" stroke="#101218" stroke-width="3"/><rect x="928" y="494" width="14" height="8" fill="#FF8A7A"/><circle cx="936" cy="486" r="3" fill="#101218"/><circle cx="946" cy="486" r="3" fill="#101218"/><circle cx="956" cy="486" r="3" fill="#101218"/></g>';

// ---------- o esqueleto: o que não muda, com marcas onde as peças variáveis entram
let esqueleto = mar;
const cortes = [grupo(esqueleto, 'dev'), grupo(esqueleto, 'obj-lembrancas'), ...variaveis.filter((id) => pedaco(mar, id)).map((id) => {
    const p = pedaco(mar, id);
    return [p.a, p.b, id];
})].sort((a, b) => b[0] - a[0]);
for (const c of cortes) {
    const id = c[2] ?? esqueleto.slice(c[0]).match(/^<g id="([^"]+)"/)[1];
    esqueleto = esqueleto.slice(0, c[0]) + `@@${id}@@` + esqueleto.slice(c[1]);
}
// as peças que só existem em dez não aparecem em mar (nenhuma, hoje): se surgirem, o script avisa
for (const id of variaveis) if (!pedaco(mar, id)) throw new Error(`${id} só existe em dez: trate à mão`);
// O esqueleto de dez tem de ser o mesmo (mudam só as peças variáveis)
let esqDez = dez;
for (const c of [grupo(esqDez, 'dev'), grupo(esqDez, 'obj-lembrancas'), ...variaveis.map((id) => pedaco(esqDez, id)).filter(Boolean).map((p) => [p.a, p.b])].sort((a, b) => b[0] - a[0])) esqDez = esqDez.slice(0, c[0]) + '@@' + esqDez.slice(c[1]);
const semMarcas = (s) => norm(s.replace(/@@[a-z-]*@@/g, '').replace(/@@/g, ''));
if (semMarcas(esqueleto) !== semMarcas(esqDez)) throw new Error('o esqueleto de dez é diferente do de mar (mudou algo além das peças variáveis)');

// ---------- JSX das variáveis
function jsxDaPeca(id, estado) {
    const texto = pedaco(mar, id).texto;
    const t = estado === 'dez' ? pedaco(dez, id)?.texto : estado === 'jan' ? paraJan(id, texto) : texto;
    if (t === undefined) return 'null';
    const j = jsx(t.replace(/^<g id="[^"]+"\s*/, '<g '));
    return `(<>${id === 'obj-porta' ? comContador(j) : j}</>)`;
}
function expressao(id) {
    const [j, m, d] = ['jan', 'mar', 'dez'].map((e) => jsxDaPeca(id, e));
    if (j === m) return `{epoca === 'dez' ? ${d} : ${m}}`;
    return `{epoca === 'dez' ? ${d} : epoca === 'jan' ? ${j} : ${m}}`;
}

// ---------- a parede
const ANOS = [1985, 1989, 2000, 2005, 2015];
const slotJsx = (t) => jsx(t.replace(/^<g /, '<g '));
const parede = `<g${lMar.transform.replace(/transform="/, ' transform="')}>
                ${jsx(lMar.moldura)}
                {epoca === 'dez' && ${jsx(contorno)}}
                ${lMar.slots.map((vazio, i) => `{cheia(lembrancas, epoca, ${i + 1}) ? (${slotJsx(lDez.slots[i])}) : (${slotJsx(vazio)})}`).join('\n                ')}
            </g>`;

let corpo = jsx(esqueleto.replace(/@@dev@@/, '').replace('@@obj-lembrancas@@', '@@PAREDE@@'));
for (const id of variaveis) corpo = corpo.replace(`@@${id}@@`, expressao(id));
corpo = corpo.replace('@@PAREDE@@', parede);
// o balão do Otávio entra logo depois do celular
const marcaDoCelular = corpo.indexOf('<rect x="935" y="542"');
const fimDoCelular = marcaDoCelular < 0 ? -1 : corpo.indexOf('</g>', marcaDoCelular);
if (fimDoCelular < 0) throw new Error('não achei o celular para pôr o balão do Otávio');
corpo = corpo.slice(0, fimDoCelular + 4) + jsx(BALAO_DO_OTAVIO) + corpo.slice(fimDoCelular + 4);
if (corpo.includes('@@')) throw new Error('sobrou marca na arte');
// Os ids dos grupos de objeto não fazem sentido dentro do SVG decorativo (o botão é HTML): saem do DOM.
const semIds = (s) => s.replace(/<g id="obj-[a-z-]+"\s*/g, '<g ').replace(/<g \s*>/g, '<g>');

const arquivo = `// GERADO por tools/escritorio/gerar-cena-2026.mjs a partir de docs/v2/telas/2026 (cena.svg e desktop-porta.html). Não edite
// à mão: mude a arte e rode o script de novo.
//
// É só desenho: nenhum evento, script, foreignObject nem endereço externo. Os objetos que o jogador toca são botões
// HTML por cima (motor/Cena.tsx), com a área de docs/escritorios/2026.json.

/** O cenário tem três folhas: janeiro (0 e 1 tarefa feita), março (2 a 4) e dezembro (5 de 5, com a porta aberta). */
export type EpocaDoCenario = 'jan' | 'mar' | 'dez';

export function cenarioDe(feitas: number): EpocaDoCenario {
    return feitas >= 5 ? 'dez' : feitas >= 2 ? 'mar' : 'jan';
}

/** A moldura de uma época se enche só com o 5/5 e só se o jogador ganhou aquela lembrança (derivada de \`progressos\` no servidor). */
function cheia(lembrancas: readonly number[], epoca: EpocaDoCenario, fase: number): boolean {
    return epoca === 'dez' && lembrancas.includes(fase);
}

export function Cenario2026({ epoca, feitas, lembrancas = [] }: { epoca: EpocaDoCenario; feitas: number; lembrancas?: readonly number[] }) {
    return (
        <>
            ${semIds(corpo)}
        </>
    );
}

/** O dev, de costas, de pé na faixa de piso. O motor o move por \`transform\`; a âncora (os pés) fica em docs/escritorios/2026.json. */
export function Dev2026() {
    return (
        <g transform="translate(${origemDoDev[1]} ${origemDoDev[2]})">
            ${jsx(internoDoDev)}
        </g>
    );
}
`;
writeFileSync(`${raiz}/resources/js/escritorio/2026/Arte2026.tsx`, arquivo);
const nos = (arquivo.match(/<(rect|circle|ellipse|path|text|g|line|polygon)\b/g) ?? []).length;
console.log(`Arte2026.tsx escrito (${(arquivo.length / 1024).toFixed(1)} KB, ${nos} tags no código; peças variáveis: ${variaveis.join(', ')}).`);
