#!/usr/bin/env node
// Converte a arte aprovada de docs/v2/telas/2000 em componentes React.
//
//   node tools/escritorio/gerar-cena-2000.mjs
//
// Entrada: cena.svg (a cena sem interface, estado "2/5") e desktop-porta.html (5/5, porta aberta, crachá na mesa).
// Saída: resources/js/escritorio/2000/Arte2000.tsx (GERADO: não edite à mão; mude a arte e rode de novo).
//
// O que o script faz de propósito (a ideia é a de gerar-cena.mjs, do 1985):
//  - separa o dev (que o motor move) do resto do cenário;
//  - troca as peças que mudam com o progresso (quadro com o calendário, porta e crachá) por três variantes:
//    "mar" é a arte aprovada (2/5), "dez" é a da porta aberta (5/5) e "jan" é DERIVADA da aprovada (o cronograma do
//    quadro com as barras pela metade): as telas aprovadas não têm o início da fase;
//  - junta retângulos vizinhos da mesma cor num só `<path>` (menos nós SVG, mesma imagem);
//  - converte atributos para JSX. A arte não leva evento, script, foreignObject nem href: o contrato confere.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const telas = `${raiz}/docs/v2/telas/2000`;
const ler = (f) => readFileSync(`${telas}/${f}`, 'utf8');

const dentroDoSvg = (s) => s.replace(/^[\s\S]*?<svg\b[^>]*>/, '').replace(/<\/svg>[\s\S]*$/, '').replace(/<title>[\s\S]*?<\/title>/, '');
const base = dentroDoSvg(ler('cena.svg'));
const dez = dentroDoSvg(ler('desktop-porta.html').match(/<svg[^>]*viewBox="0 0 1280 800"[\s\S]*?<\/svg>/)[0]);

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
const trocar = (s, de, para) => {
    if (!s.includes(de)) throw new Error(`não achei: ${de}`);
    return s.replace(de, para);
};

// ---------- JSX
const camel = (n) => n.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const styleParaJsx = (css) => {
    const itens = css
        .split(';')
        .filter((x) => x.trim())
        .map((x) => {
            const [k, ...v] = x.split(':');
            return `${camel(k.trim())}: ${JSON.stringify(v.join(':').trim().replace(/,(?=\S)/g, ', '))}`;
        });
    return `{{ ${itens.join(', ')} }}`;
};
function jsx(s) {
    return s
        .split(/(<[^<>]+>)/)
        .map((parte) => {
            if (!parte.startsWith('<')) return parte.replace(/>/g, '&gt;').replace(/\{/g, '&#123;').replace(/\}/g, '&#125;');
            const m = parte.match(/^<(\/?)([A-Za-z][\w]*)([\s\S]*?)(\/?)>$/);
            if (!m) throw new Error(`tag estranha: ${parte.slice(0, 60)}`);
            const [, fecha, tag, attrs, auto] = m;
            if (fecha) return `</${tag}>`;
            const ajustados = attrs
                .replace(/\sstyle="([^"]*)"/, (_, css) => ` style=${styleParaJsx(css)}`)
                .replace(/\s([a-z][\w-]*)=/g, (a, n) => ` ${camel(n)}=`)
                .replace(/\s+$/, '');
            return `<${tag}${ajustados}${auto ? ' /' : ''}>`;
        })
        .join('')
        .replace(/ \/ \/>/g, ' />');
}

// ---------- retângulos vizinhos da mesma cor viram um path (a ordem de desenho não muda)
const RETANGULO = /<rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)" fill="(#[0-9A-Fa-f]{6})"\s*\/>/g;
function fundir(s) {
    const re = new RegExp(`(?:${RETANGULO.source}){2,}`, 'g');
    return s.replace(re, (corrida) => {
        const grupos = [];
        for (const m of corrida.matchAll(RETANGULO)) {
            const [original, x, y, w, h, cor] = m;
            const traco = `M${x} ${y}h${w}v${h}h-${w}z`;
            const ultimo = grupos[grupos.length - 1];
            if (ultimo && ultimo.cor === cor) {
                ultimo.d += traco;
                ultimo.n += 1;
            } else grupos.push({ cor, d: traco, n: 1, original });
        }
        return grupos.map((g) => (g.n === 1 ? g.original : `<path d="${g.d}" fill="${g.cor}" />`)).join('');
    });
}

// ---------- o dev sai da cena
const [da, db] = grupo(base, 'obj-dev');
const grupoDoDev = base.slice(da, db);
const internoDoDev = grupoDoDev.replace(/^<g id="obj-dev"/, '<g');
// O dev de pé da tela da porta aberta (5/5): sem a cadeira, com as pernas. É a segunda variante do `Dev`.
const [pa, pb] = grupo(dez, 'obj-dev');
const internoDoDevDePe = dez.slice(pa, pb).replace(/^<g id="obj-dev"/, '<g');

// ---------- as peças que variam
// O cronograma do quadro, por barra: [y, largura pintada, x do cinza, largura do cinza, cor] na arte aprovada.
const BARRAS = [
    [132, 40, 114, 20, '#7A2E5D'],
    [149, 58, 132, 10, '#2C7A7B'],
    [166, 30, 104, 34, '#3D5A80'],
    [183, 76, 150, 6, '#C2410C'],
];
function quadroDeJaneiro(quadro) {
    // Início da fase: só um pedaço de cada barra está pintado. É o único desvio da arte aprovada.
    const pintada = [18, 28, 14, 36];
    let q = quadro;
    BARRAS.forEach(([y, w, xc, wc, cor], i) => {
        const fim = xc + wc;
        const x = 70 + pintada[i] + 4;
        q = trocar(q, `<rect x="70" y="${y}" width="${w}" height="8" fill="${cor}"/>`, `<rect x="70" y="${y}" width="${pintada[i]}" height="8" fill="${cor}"/>`);
        q = trocar(q, `<rect x="${xc}" y="${y}" width="${wc}" height="8" fill="#D2D2CB"/>`, `<rect x="${x}" y="${y}" width="${fim - x}" height="8" fill="#D2D2CB"/>`);
    });
    return q;
}

const quadroMar = textoDe(base, 'obj-quadro');
const variantes = {
    'obj-quadro': { jan: quadroDeJaneiro(quadroMar), mar: quadroMar, dez: textoDe(dez, 'obj-quadro') },
    'obj-porta': { jan: textoDe(base, 'obj-porta'), mar: textoDe(base, 'obj-porta'), dez: textoDe(dez, 'obj-porta') },
    // O crachá só existe depois da porta aberta (o motor só mostra o objeto nesse estado).
    'obj-cracha': { jan: '', mar: '', dez: textoDe(dez, 'obj-cracha') },
};
const VARIAVEIS = Object.keys(variantes);

// Outras três peças soltas mudam na tela da porta aberta: a lâmpada sobre a porta apaga, a luz do corredor cai no chão
// e os dois disquetes saem da mesa (o crachá toma o lugar). A cadeira vazia entra só no 5/5, quando o dev é o de pé
// (variante `de-pe` do `Dev`): sentado, ele cobriria o desenho dela.
const LAMPADA = '<rect x="1156" y="334" width="18" height="14" fill="#26282B" rx="2"/>';
const DISQUETES = base.match(/<g transform="rotate\(-14 819 526\)" >[\s\S]*?<\/g><g transform="rotate\(4 819 526\)" >[\s\S]*?<\/g>/)[0];
const LUZ = '<path d="M1120 600H1240L1276 704H1090z" fill="#D9AE63" />';
const CADEIRA_VAZIA = '<rect x="906" y="690" width="68" height="96" fill="#26282B" rx="16"/>';
for (const [fonte, peca] of [[base, LAMPADA], [base, DISQUETES], [dez, LUZ], [dez, CADEIRA_VAZIA]]) if (!fonte.includes(peca)) throw new Error(`peça solta não achada: ${peca.slice(0, 50)}`);

// Tudo o mais tem de ser igual nas duas telas aprovadas (fora o dev, que o motor move): se a arte mudar em outro lugar,
// o script para em vez de apagar a mudança.
const semVariaveis = (s, soltas) => {
    let r = s;
    for (const id of ['obj-dev', ...VARIAVEIS]) {
        try {
            const [a, b] = grupo(r, id);
            r = r.slice(0, a) + r.slice(b);
        } catch {
            // o crachá não existe na arte de 2/5
        }
    }
    for (const peca of soltas) r = r.replace(peca, '');
    return r;
};
if (semVariaveis(base, [LAMPADA, DISQUETES]) !== semVariaveis(dez, [LUZ, CADEIRA_VAZIA])) throw new Error('A arte de 5/5 muda algo além do que o gerador conhece: ensine o gerador.');

let sem = base;
const cortes = [grupo(sem, 'obj-dev'), ...['obj-quadro', 'obj-porta'].map((id) => grupo(sem, id))].sort((a, b) => b[0] - a[0]);
for (const [a, b] of cortes) {
    const id = sem.slice(a).match(/^<g id="([^"]+)"/)[1];
    sem = sem.slice(0, a) + `@@${id}@@` + sem.slice(b);
}
sem = trocar(sem, LAMPADA, '@@lampada@@');
sem = trocar(sem, DISQUETES, '@@mesa@@');
sem = trocar(sem, '<g id="obj-apostila"', '@@luz@@<g id="obj-apostila"');

// A etiqueta da porta traz o contador baked ("2/5"): vira expressão (depois do JSX, que escaparia a chave).
const comContador = (s) => s.replace(/>2\/5<\/text>/, '>{feitas}/5</text>');
const jsxDaVariante = (id, estado) => {
    const t = jsx(fundir(variantes[id][estado]).replace(/^<g id="[^"]+"\s*>/, '<g>'));
    return id === 'obj-porta' ? comContador(t) : t;
};

let corpo = jsx(fundir(sem)).replace('@@obj-dev@@', '@@cadeira@@');
for (const id of ['obj-quadro', 'obj-porta']) {
    const expr = `{epoca === 'dez' ? (${jsxDaVariante(id, 'dez')}) : epoca === 'jan' ? (${jsxDaVariante(id, 'jan')}) : (${jsxDaVariante(id, 'mar')})}`;
    corpo = corpo.replace(`@@${id}@@`, expr);
}
const solta = (t) => `<>${jsx(fundir(t))}</>`;
corpo = corpo.replace('@@cadeira@@', `{epoca === 'dez' && (${solta(CADEIRA_VAZIA)})}`);
corpo = corpo.replace('@@lampada@@', `{epoca !== 'dez' && (${solta(LAMPADA)})}`);
corpo = corpo.replace('@@luz@@', `{epoca === 'dez' && (${solta(LUZ)})}`);
// O nome do crachá é o do jogador, escrito errado de propósito (cracha.ts); o texto da tela aprovada ("ANNA") é só o exemplo.
const cracha = jsxDaVariante('obj-cracha', 'dez').replace(/fontSize="17"([^>]*)>ANNA</, 'fontSize={tamanhoDoNomeNoCracha(nome)}$1>{nome}<');
if (!cracha.includes('{nome}')) throw new Error('o nome do crachá não foi achado na arte');
corpo = corpo.replace('@@mesa@@', `{epoca === 'dez' ? (${cracha}) : (${solta(DISQUETES)})}`);
if (corpo.includes('@@')) throw new Error('sobrou marca na arte');

// Os ids dos grupos de objeto não fazem sentido dentro do SVG decorativo (o botão é HTML): saem do DOM.
const semIds = (s) => s.replace(/<g id="obj-[a-z-]+"/g, '<g');

const arquivo = `// GERADO por tools/escritorio/gerar-cena-2000.mjs a partir de docs/v2/telas/2000 (cena.svg e desktop-porta.html).
// Não edite à mão: mude a arte e rode o script de novo.
//
// É só desenho: nenhum evento, script, foreignObject nem endereço externo. Os objetos que o jogador toca são botões
// HTML por cima (motor/Cena.tsx), com a área de docs/escritorios/2000.json.

import { nomeNoCracha, tamanhoDoNomeNoCracha } from './cracha';

/** O quadro e a porta têm três variantes: janeiro (0 e 1 tarefa feita), março (2 a 4) e dezembro (5 de 5, porta aberta, crachá na mesa). */
export type EpocaDoCenario = 'jan' | 'mar' | 'dez';

export function cenarioDe(feitas: number): EpocaDoCenario {
    return feitas >= 5 ? 'dez' : feitas >= 2 ? 'mar' : 'jan';
}

export function Cenario2000({ epoca, feitas, jogador }: { epoca: EpocaDoCenario; feitas: number; jogador?: string }) {
    const nome = nomeNoCracha(jogador);
    return (
        <>
            ${semIds(corpo)}
        </>
    );
}

/**
 * O dev, de costas. Sentado na cadeira da mesa é o padrão; \`de-pe\` é o da tela da porta aberta (5/5), ao lado da cadeira vazia.
 * O motor o move por \`transform\`; a âncora (o chão sob a cadeira) fica em docs/escritorios/2000.json.
 */
export function Dev2000({ variante }: { variante?: string }) {
    if (variante === 'de-pe') {
        return (
            <>
                ${semIds(jsx(fundir(internoDoDevDePe)))}
            </>
        );
    }
    return (
        <>
            ${semIds(jsx(fundir(internoDoDev)))}
        </>
    );
}
`;
writeFileSync(`${raiz}/resources/js/escritorio/2000/Arte2000.tsx`, arquivo);
const nos = (arquivo.match(/<(rect|circle|ellipse|path|text|g|line|polygon|clipPath)\b/g) ?? []).length;
console.log(`Arte2000.tsx escrito (${(arquivo.length / 1024).toFixed(1)} KB, ${nos} tags no código, 3 variantes das peças que mudam).`);
