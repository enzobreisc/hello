import type { TestePhp } from './apoio';
import { contem, esperar, naoContem, Reprovado, semAvisos } from './apoio';

const ola = (nome: string) => `<h1>hello, ${nome}</h1>`;

export const PHP1: TestePhp[] = [
    {
        id: 'php-1-e1-t1',
        rodar: async ({ c }) => {
            const r = await c.post({ nome: 'Ana' });
            semAvisos(r);
            contem(r, ola('Ana'), 'POST nome=Ana');
        },
    },
    {
        id: 'php-1-e1-t2',
        rodar: async ({ c }) => {
            const r = await c.post({ nome: 'Ana' });
            semAvisos(r);
            esperar(r.corpo.includes('<form'), 'O formulário sumiu da página depois do envio (faltou <form>).');
            esperar(/<input[^>]*name="nome"/.test(r.corpo) || r.corpo.includes('name="nome"'), 'O campo name="nome" sumiu do formulário.');
        },
    },
    {
        id: 'php-1-e1-t3',
        rodar: async ({ c }) => {
            const r = await c.post({ nome: '  Ana  ' });
            semAvisos(r);
            contem(r, ola('Ana'), "POST nome='  Ana  '");
        },
    },
    {
        id: 'php-1-e2-t1',
        rodar: async ({ c }) => {
            for (const nome of ['', '   ']) {
                const r = await c.post({ nome });
                semAvisos(r);
                contem(r, '<p>Escreva o seu nome.</p>', `POST nome='${nome}'`);
                naoContem(r, '<h1>', `POST nome='${nome}'`);
            }
        },
    },
    {
        id: 'php-1-e2-t2',
        rodar: async ({ c }) => {
            const a = await c.post({});
            semAvisos(a, 'POST sem o campo nome');
            // docs/testes/php-1.md pede o aviso aqui, mas a solução oficial só mostra o formulário (sem campo, nada foi "digitado"):
            // os dois valem, desde que a página não vaze aviso do PHP e continue com o formulário.
            esperar(a.corpo.includes('<form'), 'O POST sem o campo nome devia continuar mostrando o formulário.');
            naoContem(a, '<h1>', 'POST sem o campo nome');
            const g = await c.get();
            semAvisos(g, 'GET sem envio');
            esperar(g.corpo.includes('<form'), 'O GET sem envio devia mostrar o formulário.');
            naoContem(g, '<h1>', 'GET sem envio');
            naoContem(g, 'Escreva o seu nome.', 'GET sem envio');
        },
    },
    {
        id: 'php-1-e2-t3',
        rodar: async ({ c }) => {
            const r = await c.post({ nome: 'José' });
            semAvisos(r);
            if (!r.corpo.includes(ola('José'))) {
                throw new Reprovado(`POST nome='José' (ISO-8859-1): esperado ${ola('José')} e a página mostrou "${r.corpo.slice(0, 120).replace(/\s+/g, ' ')}". Passe o conjunto de caracteres ao htmlspecialchars.`);
            }
        },
    },
    {
        id: 'php-1-e3-t1',
        rodar: async ({ c }) => {
            const r = await c.post({ nome: '<b>Ana</b>' });
            semAvisos(r);
            contem(r, '&lt;b&gt;Ana&lt;/b&gt;', 'POST nome=<b>Ana</b>');
            naoContem(r, '<b>Ana', 'POST nome=<b>Ana</b>');
        },
    },
    {
        id: 'php-1-e3-t2',
        rodar: async ({ c }) => {
            const r = await c.post({ nome: 'x" onfocus="alert(1)' });
            semAvisos(r);
            contem(r, 'value="x&quot; onfocus=&quot;alert(1)"', 'o nome devolvido ao campo do formulário');
            naoContem(r, 'x" onfocus', 'o campo do formulário');
        },
    },
    {
        id: 'php-1-e3-t3',
        rodar: async ({ c }) => {
            const r = await c.post({ nome: 'a'.repeat(5000) });
            semAvisos(r);
            const m = /<h1>hello, (a*)<\/h1>/.exec(r.corpo);
            esperar(m !== null, 'Com um nome de 5000 letras o <h1> sumiu ou veio diferente do esperado.');
            esperar((m as RegExpExecArray)[1].length === 50, `O <h1> devia mostrar exatamente 50 letras, mostrou ${(m as RegExpExecArray)[1].length}.`);
        },
    },
];
