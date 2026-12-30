#!/usr/bin/env node
// Converte a arte aprovada de docs/v2/telas/2005 em componentes React.
//
//   node tools/escritorio/gerar-cena-2005.mjs
//
// Entrada: cena.svg (a cena sem interface, estado "junho, 2/5") e a variante que a tela aprovada mostra para o fim
// (desktop-porta.html = 5/5: porta aberta, caixas de panelas fora, boleto na mesa).
// Saída: resources/js/escritorio/2005/Arte2005.tsx (GERADO: não edite à mão; mude a arte e rode de novo).
//
// O que o script faz de propósito:
//  - separa o dev (que o motor move) do resto do cenário;
//  - troca as peças que mudam com o progresso (calendário, porta, caixas de panelas, celular/boleto) por variantes;
//  - a etiqueta do kit ("1 un.") e o contador da porta viram expressões de `feitas`;
//  - junta as ripas finas do forro e do piso em `<path>` (menos nós SVG);
//  - converte atributos para JSX. A arte não leva evento, script, foreignObject nem href: o contrato confere.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const telas = `${raiz}/docs/v2/telas/2005`;
const ler = (f) => readFileSync(`${telas}/${f}`, 'utf8');

const dentroDoSvg = (s) => s.replace(/^[\s\S]*?<svg\b[^>]*>/, '').replace(/<\/svg>[\s\S]*$/, '').replace(/<title>[\s\S]*?<\/title>/, '');
const svgDoHtml = (f) => dentroDoSvg(ler(f).match(/<svg class="e2005-cena"[\s\S]*?<\/svg>/)[0]);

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

// ---------- o dev sai da cena (o grupo traz a própria escala; a âncora do JSON é o chão sob ele)
const [da, db] = grupo(base, 'dev');
const grupoDoDev = base.slice(da, db).replace(/^<g id="dev"\s*/, '<g ');

// ---------- as ripas finas do forro e do piso (antes do primeiro grupo) viram paths por cor
function juntarRipas(s) {
    const corte = s.indexOf('<g ');
    const fundo = s.slice(0, corte);
    const por = new Map();
    const novo = fundo.replace(/<rect x="(-?\d+(?:\.\d+)?)" y="(\d+)" width="(\d+)" height="(\d+)" fill="(#[0-9A-Fa-f]{6})"\s*\/>/g, (m, x, y, w, h, cor) => {
        if (Number(w) > 6) return m;
        por.set(cor, `${por.get(cor) ?? ''}M${x} ${y}h${w}v${h}h-${w}z`);
        return '';
    });
    return novo + [...por].map(([cor, d]) => `<path d="${d}" fill="${cor}" />`).join('') + s.slice(corte);
}

// ---------- as peças que variam com o progresso
const flat = (s) => s.replace(/^<g id="[^"]+"\s*>/, '').replace(/<\/g>$/, '');
const calJan = textoDe(base, 'obj-calendario')
    .replace('>JUN 2005<', '>MAI 2005<')
    .replace('>12</text>', '>3</text>')
    .replace(/<path d="M176 130[^>]*\/>/, '')
    .replace('>Namorados<', '>Pedidos<');
if (calJan === textoDe(base, 'obj-calendario')) throw new Error('o calendário de janeiro não mudou');
// Depois de sql-5 as caixas saem; fica uma caixa vazia, achatada, para o objeto não apontar para a parede nua.
const caixaVazia =
    '<rect x="962" y="584" width="96" height="16" fill="#C9A06A" rx="3" /><rect x="962" y="594" width="96" height="6" fill="#9B7440" /><rect x="1004" y="584" width="10" height="12" fill="#9B7440" opacity="0.55"/>';
const panelasDez = textoDe(dez, 'obj-caixas-panelas').replace(/<\/g>$/, `${caixaVazia}</g>`);
const variantes = {
    'obj-calendario': { jan: calJan, mar: textoDe(base, 'obj-calendario'), dez: textoDe(base, 'obj-calendario') },
    'obj-caixas-panelas': { jan: textoDe(base, 'obj-caixas-panelas'), mar: textoDe(base, 'obj-caixas-panelas'), dez: panelasDez },
    'obj-porta': { jan: textoDe(base, 'obj-porta'), mar: textoDe(base, 'obj-porta'), dez: textoDe(dez, 'obj-porta') },
    // O celular toca (aros âmbar) até o fim; com 5/5 a mesa tem o boleto emoldurado no lugar dele (como na tela aprovada).
    'obj-celular': { jan: textoDe(base, 'obj-celular'), mar: textoDe(base, 'obj-celular'), dez: textoDe(dez, 'obj-boleto-emoldurado') },
};
const VARIAVEIS = Object.keys(variantes);
const comContador = (s) => s.replace(/>2\/5<\/text>/, '>{feitas}/5</text>');

let sem = base;
const cortes = [grupo(sem, 'dev'), ...VARIAVEIS.map((id) => grupo(sem, id))].sort((a, b) => b[0] - a[0]);
for (const [a, b] of cortes) {
    const id = sem.slice(a).match(/^<g id="([^"]+)"/)[1];
    sem = sem.slice(0, a) + `@@${id}@@` + sem.slice(b);
}
sem = juntarRipas(sem);

function jsxDaVariante(id, estado) {
    const t = jsx(variantes[id][estado].replace(/^<g id="([^"]+)"\s*>/, '<g id="$1">'));
    return id === 'obj-porta' ? comContador(t) : t;
}

let corpo = jsx(sem).replace('@@dev@@', '');
for (const id of VARIAVEIS) {
    const expr = `{epoca === 'dez' ? (${jsxDaVariante(id, 'dez')}) : epoca === 'jan' ? (${jsxDaVariante(id, 'jan')}) : (${jsxDaVariante(id, 'mar')})}`;
    corpo = corpo.replace(`@@${id}@@`, expr);
}
// A etiqueta do kit vai de "1 un." para "0 un." depois de sql-4 (nunca "-1"): a quarta tarefa feita.
const etiqueta = '>KIT JANTAR: 1 un.</text>';
if (!corpo.includes(etiqueta)) throw new Error('a etiqueta do kit não está na cena');
corpo = corpo.replace(etiqueta, ">KIT JANTAR: {feitas >= 4 ? '0' : '1'} un.</text>");
if (corpo.includes('@@')) throw new Error('sobrou marca na arte');

// Os ids dos grupos não fazem sentido dentro do SVG decorativo (o botão é HTML): saem do DOM.
const semIds = (s) => s.replace(/<g id="[^"]+"\s*>/g, '<g>');

const arquivo = `// GERADO por tools/escritorio/gerar-cena-2005.mjs a partir de docs/v2/telas/2005 (cena.svg e desktop-porta.html).
// Não edite à mão: mude a arte e rode o script de novo.
//
// É só desenho: nenhum evento, script, foreignObject nem endereço externo. Os objetos que o jogador toca são botões
// HTML por cima (motor/Cena.tsx), com a área de docs/escritorios/2005.json.

/** Três folhas: maio (0 e 1 tarefa feita), junho (2 a 4) e o fim, com a porta aberta e o boleto na mesa. */
export type EpocaDoCenario = 'jan' | 'mar' | 'dez';

export function cenarioDe(feitas: number): EpocaDoCenario {
    return feitas >= 5 ? 'dez' : feitas >= 2 ? 'mar' : 'jan';
}

export function Cenario2005({ epoca, feitas }: { epoca: EpocaDoCenario; feitas: number }) {
    return (
        <>
            ${semIds(corpo)}
        </>
    );
}

/** O dev, de costas, na cadeira. O motor o move por \`transform\`; a âncora (o chão sob a cadeira) fica em docs/escritorios/2005.json. */
export function Dev2005() {
    return (
        ${semIds(jsx(grupoDoDev))}
    );
}
`;
writeFileSync(`${raiz}/resources/js/escritorio/2005/Arte2005.tsx`, arquivo);
const nos = (arquivo.match(/<(rect|circle|ellipse|path|text|g|line|polygon)\b/g) ?? []).length;
console.log(`Arte2005.tsx escrito (${(arquivo.length / 1024).toFixed(1)} KB, ${nos} tags no código).`);
