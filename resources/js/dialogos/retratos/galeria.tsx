/**
 * Ensaio visual dos retratos, para revisão. Gera um HTML estático com todos os
 * personagens de docs/dialogos/*.json × as 23 emoções, os retratos falando e as
 * mídias dos cartões "Quem foi". Rode `node resources/js/dialogos/retratos/gerar-galeria.mjs`.
 */
import { renderToStaticMarkup } from 'react-dom/server';

import CartaoMidia, { TIPOS_MIDIA } from './CartaoMidia';
import { EMOCOES } from './emocoes';
import { PERSONAGENS, aparenciaDe } from './personagens';
import Retrato from './Retrato';

interface PersonagemRoteiro {
    id: string;
    nome: string;
    cor: string;
    humor_padrao: string;
    papel: string;
}

interface NoRoteiro {
    cartao?: string;
    midia?: string;
}

interface Roteiro {
    id: string;
    de_ano: number;
    para_ano: number;
    personagens: PersonagemRoteiro[];
    nos: NoRoteiro[];
    quem_foi: { id: string; nome: string; anos: string }[];
}

const roteiros = Object.values(import.meta.glob<Roteiro>('../../../../docs/dialogos/*.json', { eager: true, import: 'default' })).sort(
    (a, b) => a.de_ano - b.de_ano || a.para_ano - b.para_ano,
);

/** Uma entrada por personagem e cor (o Hello muda de cor por época, o Leo também). */
export function elenco(): (PersonagemRoteiro & { arquivo: string; ano: number })[] {
    const vistos = new Set<string>();
    const lista: (PersonagemRoteiro & { arquivo: string; ano: number })[] = [];
    for (const r of roteiros) {
        for (const p of r.personagens) {
            const chave = `${p.id}${p.cor}`;
            if (!vistos.has(chave)) {
                vistos.add(chave);
                lista.push({ ...p, arquivo: r.id, ano: r.para_ano });
            }
        }
    }
    return lista;
}

export function quemFoi(): { id: string; nome: string; anos: string; midia: string; arquivo: string }[] {
    const lista = [];
    for (const r of roteiros) {
        for (const q of r.quem_foi) {
            const no = r.nos.find((n) => n.cartao === q.id);
            lista.push({ ...q, midia: no?.midia ?? 'silhueta', arquivo: r.id });
        }
    }
    return lista;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function gerarGaleria(css: string): string {
    const pessoas = elenco();
    const linhas = pessoas
        .map((p) => {
            const ap = p.id === 'hello' ? null : aparenciaDe(p.id);
            const descricao = ap ? ap.descricao : `PC da época (cor ${p.cor}): a tela é o rosto.`;
            const celulas = EMOCOES.map(
                (e) =>
                    `<figure${e === p.humor_padrao ? ' class="padrao"' : ''}>${renderToStaticMarkup(
                        <Retrato personagemId={p.id} nome={p.nome} cor={p.cor} emocao={e} falando={false} tamanho={96} />,
                    )}<figcaption>${e}</figcaption></figure>`,
            ).join('');
            return `<section><h2>${esc(p.nome)} <small>${esc(p.id)} · ${p.cor} · ${esc(p.arquivo)} (${p.ano}) · padrão: ${p.humor_padrao}</small></h2><p>${esc(p.papel)}. ${esc(descricao)}</p><div class="grade">${celulas}</div></section>`;
        })
        .join('\n');

    const falando = pessoas
        .map(
            (p) =>
                `<figure>${renderToStaticMarkup(
                    <Retrato personagemId={p.id} nome={p.nome} cor={p.cor} emocao={p.humor_padrao} falando tamanho={128} />,
                )}<figcaption>${esc(p.nome.split(' ')[0])}</figcaption></figure>`,
        )
        .join('');

    const tipos = TIPOS_MIDIA.map(
        (t) => `<figure>${renderToStaticMarkup(<CartaoMidia tipo={t} nome="Pessoa Exemplo" anos="1900–1990" tamanho={128} />)}<figcaption>${t}</figcaption></figure>`,
    ).join('');

    const cartoes = quemFoi()
        .map(
            (q) =>
                `<figure>${renderToStaticMarkup(<CartaoMidia tipo={q.midia} nome={q.nome} anos={q.anos} tamanho={96} />)}<figcaption>${esc(q.id)} · ${q.midia}</figcaption></figure>`,
        )
        .join('');

    const desenhados = Object.keys(PERSONAGENS).length + 1;

    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>hello.* · galeria de retratos</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body { margin: 0; padding: 32px; background: #101218; color: #F2F0E8; font: 15px/1.45 system-ui, sans-serif; }
h1 { font: 600 28px ui-monospace, monospace; margin: 0 0 4px; }
h1 span { color: #FFB23E; }
h2 { font-size: 18px; margin: 32px 0 4px; }
h2 small { color: #B9BCC8; font-weight: 400; font-size: 13px; }
p { color: #B9BCC8; margin: 0 0 12px; max-width: 900px; }
.grade { display: flex; flex-wrap: wrap; gap: 10px; }
figure { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 4px; }
figcaption { font: 13px ui-monospace, monospace; color: #B9BCC8; }
figure.padrao figcaption { color: #FFB23E; }
.parado .retrato * { animation: none !important; }
label { color: #B9BCC8; }
</style>
<style>${css}</style>
</head>
<body>
<h1>hello<span>.*</span> · retratos</h1>
<p>${pessoas.length} entradas de elenco (${desenhados} desenhos: Hello por época e ${desenhados - 1} pessoas fictícias) × ${EMOCOES.length} emoções, a 96 px. Em âmbar, o <code>humor_padrao</code> de cada um. Gerado por <code>gerar-galeria.mjs</code>; não edite à mão.</p>
<p><label><input type="checkbox" id="parar"> parar animações (o jogo também respeita prefers-reduced-motion)</label></p>
<div id="tudo">
<h2>Falando <small>(boca animada, piscar e respiração)</small></h2>
<div class="grade">${falando}</div>
${linhas}
<h2>Cartões "Quem foi" <small>pessoas reais: sem rosto, só mídia</small></h2>
<p>Os seis tipos de <code>midia</code>:</p>
<div class="grade">${tipos}</div>
<p>Os cartões dos roteiros:</p>
<div class="grade">${cartoes}</div>
</div>
<script>
document.getElementById('parar').addEventListener('change', function (e) {
  document.getElementById('tudo').classList.toggle('ret-sem-movimento', e.target.checked);
});
</script>
</body>
</html>
`;
}
