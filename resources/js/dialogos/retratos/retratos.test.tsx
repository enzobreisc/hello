/**
 * Todo personagem dos roteiros × toda emoção renderiza, falando e calado, e
 * pessoas reais nunca têm retrato. Rode: npx vitest run resources/js/dialogos/retratos
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import CartaoMidia, { TIPOS_MIDIA } from './CartaoMidia';
import { EMOCOES, POSES } from './emocoes';
import { elenco, quemFoi } from './galeria';
import { EPOCA_POR_COR } from './partes/Hello';
import { PERSONAGENS, temDesenhoProprio } from './personagens';
import Retrato from './Retrato';

interface Roteiro {
    personagens: { id: string; nome: string; cor: string; humor_padrao: string }[];
    nos: { falante: string; emocao: string; midia?: string }[];
    quem_foi: { id: string; nome: string }[];
}

const roteiros = Object.values(import.meta.glob<Roteiro>('../../../../docs/dialogos/*.json', { eager: true, import: 'default' }));
const pessoas = elenco();

function render(id: string, cor: string, emocao: string, falando: boolean) {
    return renderToStaticMarkup(<Retrato personagemId={id} nome={`Nome de ${id}`} cor={cor} emocao={emocao} falando={falando} tamanho={96} />);
}

describe('roteiros', () => {
    it('encontra todos os arquivos de diálogo (7 viagens e 2 pontes)', () => {
        expect(roteiros).toHaveLength(9);
        expect(pessoas.length).toBeGreaterThan(10);
    });

    it('todo personagem dos roteiros tem desenho próprio', () => {
        const semDesenho = pessoas.filter((p) => !temDesenhoProprio(p.id)).map((p) => p.id);
        expect(semDesenho).toEqual([]);
    });

    it('toda emoção usada nos roteiros e todo humor_padrao têm pose', () => {
        const usadas = new Set<string>();
        for (const r of roteiros) {
            r.nos.forEach((n) => usadas.add(n.emocao));
            r.personagens.forEach((p) => usadas.add(p.humor_padrao));
        }
        for (const e of usadas) {
            expect(POSES).toHaveProperty(e);
        }
        expect(EMOCOES).toHaveLength(23);
    });

    it('toda cor do Hello nos roteiros corresponde a uma época', () => {
        const cores = pessoas.filter((p) => p.id === 'hello').map((p) => p.cor.toUpperCase());
        expect(new Set(cores).size).toBe(6);
        cores.forEach((c) => expect(EPOCA_POR_COR).toHaveProperty(c));
    });
});

describe('Retrato', () => {
    for (const p of pessoas) {
        it(`${p.id} (${p.cor}) renderiza as ${EMOCOES.length} emoções, calado e falando`, () => {
            for (const e of EMOCOES) {
                const calado = render(p.id, p.cor, e, false);
                const falando = render(p.id, p.cor, e, true);
                expect(calado).toMatch(/^<svg[^>]*role="img"/);
                expect(calado).toContain('aria-label="Nome de');
                expect(calado).not.toContain('ret-boca-b');
                expect(calado).not.toContain('NaN');
                expect(falando).toContain('ret-falando');
                expect(falando).toContain('ret-boca-b');
                expect(falando).not.toContain('NaN');
            }
        });
    }

    it('cada pose é diferente das outras para uma pessoa e para o Hello', () => {
        for (const [id, cor] of [
            ['vania', '#A8D8B9'],
            ['hello', '#5CFF8F'],
            ['hello', '#B79CFF'],
        ]) {
            const desenhos = EMOCOES.map((e) => render(id, cor, e, false).replace(/data-emocao="[^"]*"|aria-label="[^"]*"|ret-emocao-\w+/g, ''));
            expect(new Set(desenhos).size).toBe(EMOCOES.length);
        }
    });

    it('não quebra com id, emoção ou cor desconhecidos', () => {
        const html = render('alguem_novo', 'azul', 'emocao_inventada', true);
        expect(html).toContain('ret-emocao-neutro');
        expect(render('narracao', '#FFFFFF', 'neutro', false)).toContain('<svg');
        expect(render('voce', '#C98F6B', 'alegre', false)).toContain('<svg');
    });

    it('ids de clipPath são únicos entre retratos na mesma árvore', () => {
        const html = renderToStaticMarkup(
            <div>
                <Retrato personagemId="hello" nome="Hello" cor="#5CFF8F" emocao="alegre" falando={false} />
                <Retrato personagemId="hello" nome="Hello" cor="#5CFF8F" emocao="alegre" falando={false} />
            </div>,
        );
        const ids = [...html.matchAll(/<clipPath id="([^"]+)"/g)].map((m) => m[1]);
        expect(new Set(ids).size).toBe(ids.length);
    });
});

describe('pessoas reais', () => {
    const reais = quemFoi();

    it('nenhuma pessoa real está no catálogo de retratos', () => {
        const nomesCatalogo = new Set(Object.keys(PERSONAGENS));
        for (const q of reais) {
            expect(nomesCatalogo.has(q.id)).toBe(false);
            expect(temDesenhoProprio(q.id)).toBe(false);
        }
        const falantes = new Set(roteiros.flatMap((r) => r.nos.map((n) => n.falante)));
        reais.forEach((q) => expect(falantes.has(q.id)).toBe(false));
    });

    it('toda mídia dos roteiros é um tipo conhecido', () => {
        reais.forEach((q) => expect(TIPOS_MIDIA).toContain(q.midia));
    });

    it('CartaoMidia renderiza os seis tipos sem rosto', () => {
        for (const t of [...TIPOS_MIDIA, 'retrato', 'desconhecido']) {
            const html = renderToStaticMarkup(<CartaoMidia tipo={t} nome="Grace Murray Hopper" anos="1906–1992" />);
            expect(html).toMatch(/^<svg[^>]*role="img"/);
            expect(html).not.toMatch(/ret-rosto|ret-olho|ret-boca|ret-sobrancelha|retrato/);
            expect(html).toContain(`data-midia="${TIPOS_MIDIA.includes(t as never) ? t : 'silhueta'}"`);
        }
    });

    it('cada cartão dos roteiros renderiza', () => {
        for (const q of reais) {
            expect(renderToStaticMarkup(<CartaoMidia tipo={q.midia} nome={q.nome} anos={q.anos} />)).toContain(q.nome);
        }
    });
});
