import type { Contexto, TestePhp } from './apoio';
import { contem, esperar, naoContem, q, Reprovado, semAvisos } from './apoio';

function recado(x: Contexto, nome: string, texto: string): void {
    x.banco.run(`INSERT INTO visitas (nome, recado) VALUES ('${q(nome)}', '${q(texto)}')`);
}

export const PHP3: TestePhp[] = [
    {
        id: 'php-3-e1-t1',
        rodar: async (x) => {
            recado(x, 'Bia', 'primeiro recado');
            recado(x, 'xX_zoeiro_Xx', 'segundo recado');
            recado(x, 'Caio', 'terceiro recado');
            const r = await x.c.get();
            semAvisos(r);
            for (const t of ['Bia', 'xX_zoeiro_Xx', 'Caio', 'primeiro recado', 'segundo recado', 'terceiro recado']) contem(r, t, 'o livro de visitas');
            const pos = ['Caio', 'xX_zoeiro_Xx', 'Bia'].map((n) => r.corpo.indexOf(n));
            esperar(pos[0] < pos[1] && pos[1] < pos[2], 'Os recados devem aparecer do mais novo para o mais velho (Caio, xX_zoeiro_Xx, Bia).');
        },
    },
    {
        id: 'php-3-e1-t2',
        rodar: async (x) => {
            recado(x, 'Eve', '<script>document.body.innerHTML = "fui eu"</script>');
            const r = await x.c.get();
            semAvisos(r);
            contem(r, '&lt;script&gt;', 'recado com <script>');
            naoContem(r, '<script', 'recado com <script>');
        },
    },
    {
        id: 'php-3-e1-t3',
        rodar: async (x) => {
            recado(x, '<i>x</i>', 'oi');
            const r = await x.c.get();
            semAvisos(r);
            contem(r, '&lt;i&gt;x&lt;/i&gt;', 'nome com etiqueta');
            naoContem(r, '<i>x', 'nome com etiqueta');
        },
    },
    {
        id: 'php-3-e2-t1',
        rodar: async (x) => {
            recado(x, 'a', '<img src=x onerror=alert(1)>');
            recado(x, 'b', '"onmouseover="alert(1)');
            const r = await x.c.get();
            semAvisos(r);
            contem(r, '&lt;img src=x onerror=alert(1)&gt;', 'recado com <img>');
            naoContem(r, '<img', 'recado com <img>');
            contem(r, '&quot;onmouseover=&quot;alert(1)', 'recado com aspas');
            naoContem(r, '"onmouseover', 'recado com aspas (use ENT_QUOTES)');
        },
    },
    {
        id: 'php-3-e2-t2',
        rodar: async (x) => {
            recado(x, 'a', 'a & b');
            recado(x, 'b', '5 &amp; 6');
            const r = await x.c.get();
            semAvisos(r);
            contem(r, 'a &amp; b', "recado 'a & b'");
            contem(r, '5 &amp;amp; 6', "recado '5 &amp; 6'");
        },
    },
    {
        id: 'php-3-e2-t3',
        rodar: async (x) => {
            recado(x, 'a', 'linha1\r\nlinha2');
            const r = await x.c.get();
            semAvisos(r);
            esperar(/linha1<br ?\/?>\s*linha2/.test(r.corpo), `O recado com duas linhas devia sair como "linha1<br />" seguido de "linha2". A página mostrou: ${r.corpo.replace(/\s+/g, ' ').slice(0, 140)}`);
        },
    },
    {
        id: 'php-3-e2-t4',
        rodar: async (x) => {
            const r = await x.c.get();
            semAvisos(r);
            contem(r, '<p>Ninguém escreveu ainda.</p>', 'livro vazio');
        },
    },
    {
        id: 'php-3-e3-t1',
        rodar: async (x) => {
            const ataque = "'); DROP TABLE visitas; --";
            const r = await x.c.post({ nome: 'Bia', recado: ataque });
            semAvisos(r);
            let linhas: unknown[][];
            try {
                linhas = x.banco.linhas('SELECT nome, recado FROM visitas');
            } catch {
                throw new Reprovado('A tabela visitas foi apagada: o texto do visitante virou comando SQL.');
            }
            esperar(linhas.length === 1, `Devia haver 1 recado gravado e há ${linhas.length}.`);
            esperar(linhas[0][1] === ataque, `O recado devia ficar gravado exatamente como foi digitado; ficou ${JSON.stringify(linhas[0][1])}.`);
            naoContem(r, ataque, 'o recado na página (falta htmlspecialchars)');
        },
    },
    {
        id: 'php-3-e3-t2',
        rodar: async (x) => {
            const longo = await x.c.post({ nome: 'Bia', recado: 'a'.repeat(600) });
            semAvisos(longo);
            const l = x.banco.linhas('SELECT recado FROM visitas');
            esperar(l.length === 1 && String(l[0][0]).length === 500, `O recado de 600 letras devia ser gravado com 500; ${l.length === 1 ? `ficou com ${String(l[0][0]).length}` : `há ${l.length} recados`}.`);
            const semNome = await x.c.post({ nome: '', recado: 'oi' });
            contem(semNome, '<p>Preencha o nome e o recado.</p>', 'nome vazio');
            const semTexto = await x.c.post({ nome: 'Bia', recado: '   ' });
            contem(semTexto, '<p>Preencha o nome e o recado.</p>', 'recado só de espaços');
            esperar(x.banco.linhas('SELECT id FROM visitas').length === 1, 'Nome vazio ou recado em branco não deviam ser gravados.');
        },
    },
    {
        id: 'php-3-e3-t3',
        rodar: async (x) => {
            for (let i = 1; i <= 25; i++) recado(x, 'autor', `recado-${String(i).padStart(2, '0')}`);
            const numeros = (corpo: string) => [...corpo.matchAll(/recado-(\d\d)/g)].map((m) => Number(m[1]));
            const pagina = async (p: string) => {
                const r = await x.c.get({ pagina: p });
                semAvisos(r, `?pagina=${p}`);
                return r;
            };
            const esperado = (de: number, ate: number) => Array.from({ length: de - ate + 1 }, (_, i) => de - i);
            const confere = (obtido: number[], alvo: number[], o_que: string) => {
                if (obtido.join() !== alvo.join()) throw new Reprovado(`${o_que}: esperado os recados ${alvo.join(', ')}; veio ${obtido.join(', ') || 'nenhum'}.`);
            };
            confere(numeros((await pagina('1')).corpo), esperado(25, 16), 'página 1');
            confere(numeros((await pagina('2')).corpo), esperado(15, 6), 'página 2');
            confere(numeros((await pagina('3')).corpo), esperado(5, 1), 'página 3');
            contem(await pagina('4'), '<p>Página inexistente.</p>', 'página 4');
            confere(numeros((await pagina('abc')).corpo), esperado(25, 16), "página 'abc'");
            confere(numeros((await pagina('-1')).corpo), esperado(25, 16), 'página -1');
            contem(await pagina('9999'), '<p>Página inexistente.</p>', 'página 9999');
        },
    },
];
