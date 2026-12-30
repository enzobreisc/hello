#!/usr/bin/env node
// Converte a arte aprovada de docs/v2/telas/2015 em componentes React.
//
//   node tools/escritorio/gerar-cena-2015.mjs
//
// Entrada: cena.svg (a cena sem interface, estado "2/5, js-3 em curso") e desktop-porta.html (5/5, porta aberta).
// Saída: resources/js/escritorio/2015/Arte2015.tsx (GERADO: não edite à mão; mude a arte e rode de novo).
//
// O que o script faz de propósito:
//  - separa o dev (que o motor move) do resto do cenário;
//  - troca as peças que mudam com o progresso por código que lê `feitas` e `epoca`: o quadro de cartões (os cartões
//    andam de A FAZER para FAZENDO e FEITO), o painel "ciclo de entrega", a porta (trancada ou aberta) e o adesivo (com estrela);
//  - tira as plaquinhas de nome da Bia, do Leo e da Carol (o motor já põe o nome de cada NPC por cima);
//  - acrescenta três peças pequenas que as telas aprovadas não desenham: a caixa de e-mail (pontos 5), o bilhete do
//    Seu Armando (13) e o Hello no canto do notebook (16). Todas chapadas, no mesmo traço;
//  - converte atributos para JSX. A arte não leva evento, script, foreignObject nem href: o contrato confere.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const telas = `${raiz}/docs/v2/telas/2015`;
const ler = (f) => readFileSync(`${telas}/${f}`, 'utf8');

const dentroDoSvg = (s) => s.replace(/^[\s\S]*?<svg\b[^>]*>/, '').replace(/<\/svg>[\s\S]*$/, '').replace(/<title>[\s\S]*?<\/title>/, '');
const svgDoHtml = (f) => dentroDoSvg(ler(f).match(/<svg class="e2015-cena"[\s\S]*?<\/svg>/)[0]);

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
    // Separa tags de texto: o texto escapa `>`, `{` e `}`.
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

// ---------- o dev sai da cena (a cena o desenha com um transform fixo: o motor soma o dele por cima)
const [da, db] = grupo(base, 'obj-dev');
const grupoDoDev = base.slice(da, db);
const transformDoDev = grupoDoDev.match(/^<g id="obj-dev" transform="([^"]+)"/)[1];
const internoDoDev = grupoDoDev.replace(/^<g id="obj-dev"[^>]*>/, '').replace(/<\/g>$/, '');

// ---------- as peças que variam com o progresso
const VARIAVEIS = ['obj-quadro-branco', 'obj-painel-ciclo', 'obj-porta', 'obj-adesivo'];
const FONTE = `font-family="'IBM Plex Mono',ui-monospace,monospace"`;

// O quadro: a moldura, o título e as colunas saem da arte aprovada; os cartões são calculados por `feitas`.
const quadroBase = textoDe(base, 'obj-quadro-branco');
const quadroCorpo = quadroBase.replace(/^<g id="[^"]+"\s*>/, '').replace(/<\/g>$/, '');
const iniDosCartoes = quadroCorpo.indexOf('<rect x="86" y="178"');
const iniDaBandeja = quadroCorpo.indexOf('<rect x="200" y="338"');
if (iniDosCartoes < 0 || iniDaBandeja < 0) throw new Error('o quadro mudou: reveja o gerador');
const quadroMoldura = quadroCorpo.slice(0, iniDosCartoes);
const quadroBandeja = quadroCorpo.slice(iniDaBandeja);

const painelBase = textoDe(base, 'obj-painel-ciclo').replace(/^<g id="[^"]+"\s*>/, '').replace(/<\/g>$/, '');
const iniDosQuadradinhos = painelBase.indexOf('<rect x="614" y="138"');
const iniDoContador = painelBase.indexOf('<text x="776"');
if (iniDosQuadradinhos < 0 || iniDoContador < 0) throw new Error('o painel mudou: reveja o gerador');
const painelMoldura = painelBase.slice(0, iniDosQuadradinhos);

const portaFechada = textoDe(base, 'obj-porta').replace(/^<g id="[^"]+"\s*>/, '<g>').replace(/>2\/5<\/text>/, '>@@FEITAS@@/5</text>');
const portaAberta = textoDe(dez, 'obj-porta').replace(/^<g id="[^"]+"\s*>/, '<g>');
const adesivoBase = textoDe(base, 'obj-adesivo').replace(/^<g id="[^"]+"\s*>/, '<g>');
const adesivoDez = textoDe(dez, 'obj-adesivo').replace(/^<g id="[^"]+"\s*>/, '<g>');

// ---------- peças novas (chapadas, no traço das aprovadas)
const caixaDeEmail = `<g><rect x="668" y="594" width="58" height="16" rx="4" fill="#8D929B" stroke="#101218" stroke-width="3"/><rect x="674" y="568" width="44" height="30" rx="3" fill="#F5F6F8" stroke="#101218" stroke-width="3" transform="rotate(-6 696 583)"/><path d="M674 570l22 14l22 -14" fill="none" stroke="#101218" stroke-width="3" stroke-linejoin="round" transform="rotate(-6 696 583)"/><rect x="680" y="574" width="44" height="30" rx="3" fill="#FFF6CC" stroke="#101218" stroke-width="3" transform="rotate(5 702 589)"/><path d="M680 576l22 14l22 -14" fill="none" stroke="#101218" stroke-width="3" stroke-linejoin="round" transform="rotate(5 702 589)"/></g>`;
const bilheteDoArmando = `<g transform="rotate(2 676 370)"><rect x="616" y="342" width="120" height="58" rx="3" fill="#A5D67B" stroke="#101218" stroke-width="3"/><text x="624" y="362" ${FONTE} font-size="13" font-weight="700" fill="#101218">Quem testa</text><text x="624" y="379" ${FONTE} font-size="13" font-weight="700" fill="#101218">o seu teste?</text><text x="624" y="394" ${FONTE} font-size="11" font-weight="600" fill="#394050">Armando</text></g>`;
const helloNoCanto = `<g><path d="M920 466l-6 10l16 -8z" fill="#FFD84A" stroke="#101218" stroke-width="3" stroke-linejoin="round"/><rect x="912" y="424" width="44" height="40" rx="12" fill="#FFD84A" stroke="#101218" stroke-width="3"/><circle cx="926" cy="441" r="3.5" fill="#101218"/><circle cx="942" cy="441" r="3.5" fill="#101218"/><path d="M924 452Q934 459 944 452" fill="none" stroke="#101218" stroke-width="3" stroke-linecap="round"/></g>`;

// ---------- o resto do cenário, com marcas no lugar do que varia
let sem = base;
const cortes = [grupo(sem, 'obj-dev'), ...VARIAVEIS.map((id) => grupo(sem, id))].sort((a, b) => b[0] - a[0]);
for (const [a, b] of cortes) {
    const id = sem.slice(a).match(/^<g id="([^"]+)"/)[1];
    sem = sem.slice(0, a) + `@@${id}@@` + sem.slice(b);
}
// Peças novas: entram logo depois do grupo a que pertencem na ordem de pintura (os ids ainda existem aqui).
const depoisDe = (texto, id, marca) => {
    const [, fim] = grupo(texto, id);
    return texto.slice(0, fim) + marca + texto.slice(fim);
};
sem = depoisDe(sem, 'obj-aquario', '@@bilhete@@');
sem = depoisDe(sem, 'obj-caneca', '@@email@@');
sem = depoisDe(sem, 'obj-notebook', '@@hello@@');
// A cena só desenha; o objeto é um botão HTML por cima. Os ids dos grupos saem do DOM.
sem = sem.replace(/<g id="obj-[a-z-]+"/g, '<g');
// As plaquinhas de nome (a Bia, o Leo e a Carol) são do motor: duas pílulas por pessoa seriam ruído.
const antes = sem.length;
sem = sem.replace(/<rect x="-?[\d.]+" y="-\d+" width="\d+" height="26" rx="13" fill="#F2F0E8" stroke="#101218" stroke-width="3"\s*\/><text [^>]*>(Bia|Leo|Carol)<\/text>/g, '');
if (antes - sem.length < 300) throw new Error('as plaquinhas de nome não saíram: reveja o gerador');

const pontos = (base.match(/<g id="obj-/g) ?? []).length;
if (pontos < 19) throw new Error(`a cena aprovada mudou (${pontos} grupos)`);

let corpo = jsx(sem.replace('@@obj-dev@@', ''))
    .replace('@@bilhete@@', jsx(bilheteDoArmando))
    .replace('@@email@@', jsx(caixaDeEmail))
    .replace('@@hello@@', jsx(helloNoCanto));

const quadro = `
            <g>
                ${jsx(quadroMoldura)}
                <Cartoes feitas={feitas} />
                ${jsx(quadroBandeja)}
            </g>`;
const painel = `
            <g>
                ${jsx(painelMoldura)}
                {[0, 1, 2, 3, 4].map((i) => (
                    <rect key={i} x={614 + i * 28} y="138" width="22" height="22" rx="4" fill={i < feitas ? '#FFD84A' : 'none'} stroke={i < feitas ? '#FFD84A' : '#F5F6F8'} strokeWidth="3" />
                ))}
                <text x="776" y="156" fontFamily="'IBM Plex Mono',ui-monospace,monospace" fontSize="13" fontWeight="700" fill="#F5F6F8" textAnchor="end">
                    {feitas}/5
                </text>
            </g>`;
const comFeitas = (s) => jsx(s).replace('@@FEITAS@@', '{feitas}');
const porta = `{epoca === 'dez' ? (${jsx(portaAberta)}) : (${comFeitas(portaFechada)})}`;
const adesivo = `{epoca === 'dez' ? (${jsx(adesivoDez)}) : (${jsx(adesivoBase)})}`;
if (adesivoBase === adesivoDez) throw new Error('o adesivo não ganhou estrela nas telas: reveja o gerador');

corpo = corpo
    .replace('@@obj-quadro-branco@@', quadro)
    .replace('@@obj-painel-ciclo@@', painel)
    .replace('@@obj-porta@@', porta)
    .replace('@@obj-adesivo@@', adesivo);
if (corpo.includes('@@')) throw new Error('sobrou marca na arte');

const arquivo = `// GERADO por tools/escritorio/gerar-cena-2015.mjs a partir de docs/v2/telas/2015 (cena.svg e desktop-porta.html).
// Não edite à mão: mude a arte e rode o script de novo.
//
// É só desenho: nenhum evento, script, foreignObject nem endereço externo. Os objetos que o jogador toca são botões
// HTML por cima (motor/Cena.tsx), com a área de docs/escritorios/2015.json.

/** Três folhas do cenário: junho (0 e 1 tarefa feita), setembro (2 a 4) e novembro (5 de 5, com a porta aberta). */
export type EpocaDoCenario = 'jan' | 'mar' | 'dez';

export function cenarioDe(feitas: number): EpocaDoCenario {
    return feitas >= 5 ? 'dez' : feitas >= 2 ? 'mar' : 'jan';
}

const MONO = "'IBM Plex Mono',ui-monospace,monospace";

const TAREFAS = [
    { id: 'js-1', cor: '#A5D67B', nome: 'Debounce', curto: 'Debounce' },
    { id: 'js-2', cor: '#7AD0E0', nome: 'Limite', curto: 'Limite' },
    { id: 'js-3', cor: '#FFD84A', nome: 'API paginada', curto: 'API' },
    { id: 'js-4', cor: '#F28E8E', nome: 'Estado', curto: 'Estado' },
    { id: 'js-5', cor: '#F2A56B', nome: 'Busca', curto: 'Busca' },
];

function Cartao({ x, y, w, h, cor, texto }: { x: number; y: number; w: number; h: number; cor: string; texto: string }) {
    return (
        <>
            <rect x={x} y={y} width={w} height={h} rx="3" fill={cor} stroke="#101218" strokeWidth="3" />
            <text x={x + 8} y={y + h / 2 + 5} fontFamily={MONO} fontSize="13" fontWeight="700" fill="#101218">
                {texto}
            </text>
        </>
    );
}

/** Os cartões do quadro: o que já foi entregue está em FEITO, a tarefa em curso em FAZENDO e as outras em A FAZER. */
function Cartoes({ feitas }: { feitas: number }) {
    const n = Math.max(0, Math.min(5, feitas));
    const feito = TAREFAS.slice(0, n);
    const atual = n < 5 ? TAREFAS[n] : null;
    const aFazer = TAREFAS.slice(n + 1);
    const apertado = aFazer.length >= 4;
    const passo = apertado ? 36 : 46;
    const altura = apertado ? 30 : 38;
    const cafe = !apertado && aFazer.length <= 2 && n < 5;
    return (
        <>
            {aFazer.map((t, i) => (
                <Cartao key={t.id} x={86} y={178 + i * passo} w={128} h={altura} cor={t.cor} texto={\`\${t.id} \${t.curto}\`} />
            ))}
            {cafe && (
                <>
                    <Cartao x={86} y={178 + aFazer.length * passo} w={128} h={38} cor="#F5F6F8" texto="comprar café" />
                    <rect x="86" y={178 + aFazer.length * passo} width="128" height="38" rx="3" fill="none" stroke="#101218" strokeWidth="3" strokeDasharray="6 5" />
                </>
            )}
            {aFazer.length === 0 && !cafe && (
                <text x="86" y="200" fontFamily={MONO} fontSize="13" fontWeight="600" fill="#5B5F6E">
                    nada a fazer
                </text>
            )}
            {atual ? (
                <>
                    <rect x="238" y="178" width="130" height="66" rx="3" fill={atual.cor} stroke="#101218" strokeWidth="3" />
                    <text x="246" y="202" fontFamily={MONO} fontSize="14" fontWeight="700" fill="#101218">
                        {atual.id}
                    </text>
                    <text x="246" y="222" fontFamily={MONO} fontSize="13" fontWeight="600" fill="#101218">
                        {atual.nome}
                    </text>
                    <circle cx="352" cy="190" r="8" fill="#F28E8E" stroke="#101218" strokeWidth="3" />
                </>
            ) : (
                <text x="238" y="200" fontFamily={MONO} fontSize="13" fontWeight="600" fill="#5B5F6E">
                    ninguém fazendo
                </text>
            )}
            {feito.map((t, i) =>
                n <= 2 ? (
                    <Cartao key={t.id} x={390} y={178 + i * 46} w={128} h={38} cor={t.cor} texto={\`\${t.id} \${t.curto}\`} />
                ) : (
                    <Cartao key={t.id} x={390 + (i % 2) * 66} y={178 + Math.floor(i / 2) * 46} w={62} h={38} cor={t.cor} texto={t.id} />
                ),
            )}
        </>
    );
}

export function Cenario2015({ epoca, feitas }: { epoca: EpocaDoCenario; feitas: number }) {
    return (
        <>
            ${corpo}
        </>
    );
}

/** O dev, de costas, na ponta da mesa comprida. O motor o move por \`transform\`; a âncora (o chão sob ele) fica em docs/escritorios/2015.json. */
export function Dev2015() {
    return (
        <g transform="${transformDoDev}">
            ${jsx(internoDoDev)}
        </g>
    );
}
`;
writeFileSync(`${raiz}/resources/js/escritorio/2015/Arte2015.tsx`, arquivo);
const nos = (arquivo.match(/<(rect|circle|ellipse|path|text|g|line|polygon)\b/g) ?? []).length;
console.log(`Arte2015.tsx escrito (${(arquivo.length / 1024).toFixed(1)} KB, ${nos} tags no código).`);
