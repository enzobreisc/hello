import type { Contexto, TestePhp } from './apoio';
import { contem, esperar, exigirLocation, hashDe, naoContem, q, Reprovado, semAvisos, semLocation } from './apoio';

async function portal(x: Contexto): Promise<void> {
    const h = await hashDe(x, 'segredo');
    x.banco.run(`INSERT INTO usuarios (id, login, hash) VALUES (1, 'ana', '${q(h)}'), (2, 'bruno', '${q(h)}')`);
    x.banco.run(`INSERT INTO pedidos (numero, cliente, total, cliente_id) VALUES (101, '', '80,00', 1), (105, '', '15,00', 1), (102, '', '35,50', 2)`);
}

async function entrar(x: Contexto, login = 'ana'): Promise<void> {
    const r = await x.c.post({ login, senha: 'segredo' }, { acao: 'entrar' });
    semAvisos(r, 'entrar');
    exigirLocation(r, 'acao=painel', 'entrar');
}

export const PHP5: TestePhp[] = [
    {
        id: 'php-5-e1-t1',
        rodar: async (x) => {
            const r = await x.c.post({ nome: '<b>Ana</b>' });
            semAvisos(r);
            contem(r, '<h1>hello, &lt;b&gt;Ana&lt;/b&gt;</h1>', 'cadastro');
        },
    },
    {
        id: 'php-5-e1-t2',
        rodar: async (x) => {
            await portal(x);
            await entrar(x);
            const p = await x.c.get({ acao: 'painel' });
            semAvisos(p, 'painel');
            contem(p, 'Você entrou como ana.', 'painel');
        },
    },
    {
        id: 'php-5-e1-t3',
        rodar: async (x) => {
            x.banco.run("INSERT INTO visitas (nome, recado) VALUES ('Eve', '<script>x</script>')");
            const r = await x.c.get({ acao: 'livro' });
            semAvisos(r);
            contem(r, '&lt;script&gt;', 'livro');
            naoContem(r, '<script', 'livro');
        },
    },
    {
        id: 'php-5-e2-t1',
        rodar: async (x) => {
            await portal(x);
            for (const acao of ['painel', 'pedidos']) {
                const r = await x.c.get({ acao });
                semAvisos(r, `?acao=${acao}`);
                exigirLocation(r, 'acao=entrar', `?acao=${acao} sem login`);
                esperar(!/Painel|Pedido 1/.test(r.corpo), `?acao=${acao} sem login mostrou conteúdo privado.`);
            }
        },
    },
    {
        id: 'php-5-e2-t2',
        rodar: async (x) => {
            await portal(x);
            await entrar(x);
            const r = await x.c.get({ acao: 'pedidos' });
            semAvisos(r);
            contem(r, 'Pedido 101', 'meus pedidos');
            contem(r, 'Pedido 105', 'meus pedidos');
            naoContem(r, 'Pedido 102', 'meus pedidos');
        },
    },
    {
        id: 'php-5-e2-t3',
        rodar: async (x) => {
            await portal(x);
            for (const acao of ['', 'entrar', 'painel', 'pedidos', 'livro', 'sair', 'admin']) {
                for (const metodo of ['GET', 'POST'] as const) {
                    const consulta: Record<string, string> = acao === '' ? {} : { acao };
                    const r = metodo === 'GET' ? await x.c.get(consulta) : await x.c.post({}, consulta);
                    semAvisos(r, `${metodo} ?acao=${acao} sem campos`);
                }
            }
        },
    },
    {
        id: 'php-5-e2-t4',
        rodar: async (x) => {
            const r = await x.c.get({ acao: 'admin' });
            semAvisos(r);
            esperar(r.cabecalhos.some((h) => /^HTTP\/1\.[01] 404 Not Found/i.test(h)), `Faltou header('HTTP/1.0 404 Not Found'); cabeçalhos enviados: ${r.cabecalhos.join(' | ') || 'nenhum'}.`);
            contem(r, '<p>Página não encontrada.</p>', 'ação desconhecida');
        },
    },
    {
        id: 'php-5-e3-t1',
        rodar: async (x) => {
            await portal(x);
            await entrar(x);
            const r = await x.c.post({ cliente: 'Bruno', cliente_id: '2' }, { acao: 'pedidos' });
            semAvisos(r);
            contem(r, 'Pedido 101', 'pedidos com cliente forjado');
            naoContem(r, 'Pedido 102', 'pedidos com cliente forjado (o navegador não escolhe de quem são os dados)');
        },
    },
    {
        id: 'php-5-e3-t2',
        rodar: async (x) => {
            await portal(x);
            await entrar(x);
            const r = await x.c.post({ nome: 'Bruno', recado: 'oi' }, { acao: 'livro' });
            semAvisos(r);
            const l = x.banco.linhas('SELECT nome, recado FROM visitas');
            esperar(l.length === 1 && l[0][0] === 'ana' && l[0][1] === 'oi', `O recado devia ficar gravado com o nome da sessão (ana); gravado: ${JSON.stringify(l)}.`);
            x.c.esquecerCookie();
            const anon = await x.c.post({ recado: 'oi' }, { acao: 'livro' });
            semAvisos(anon);
            exigirLocation(anon, 'acao=entrar', 'recado sem login');
            esperar(x.banco.linhas('SELECT id FROM visitas').length === 1, 'Sem login nada pode ser gravado.');
        },
    },
    {
        id: 'php-5-e3-t3',
        rodar: async (x) => {
            await portal(x);
            await entrar(x);
            const s = await x.c.get({ acao: 'sair' });
            semAvisos(s);
            exigirLocation(s, 'hello.php', 'sair');
            const p = await x.c.get({ acao: 'painel' });
            exigirLocation(p, 'acao=entrar', 'painel depois de sair');
            for (const [i, r] of x.c.respostas.entries()) {
                esperar(r.cabecalhos.some((h) => /^content-type:.*charset=ISO-8859-1/i.test(h)), `A resposta ${i + 1} não declarou charset=ISO-8859-1 no Content-Type.`);
            }
        },
    },
    {
        id: 'php-5-e1-t4',
        rodar: async (x) => {
            for (let i = 1; i <= 12; i++) x.banco.run(`INSERT INTO visitas (nome, recado) VALUES ('Eve', 'msg-${String(i).padStart(2, '0')}')`);
            const r = await x.c.get({ acao: 'livro' });
            semAvisos(r);
            const vistos = [...r.corpo.matchAll(/msg-(\d\d)/g)].map((m) => Number(m[1]));
            esperar(
                vistos.length === 10 && vistos.every((n, i) => n === 12 - i),
                `O livro devia listar os 10 recados mais novos, do mais novo para o mais velho (12 a 3); listou: ${vistos.join(', ') || 'nenhum'}.`,
            );
        },
    },
    {
        id: 'php-5-e2-t5',
        rodar: async (x) => {
            for (const nome of ['', '   ']) {
                const r = await x.c.post({ nome });
                semAvisos(r);
                contem(r, '<p>Escreva o seu nome.</p>', `cadastro com nome='${nome}'`);
                naoContem(r, '<h1>', `cadastro com nome='${nome}'`);
            }
            const sem = await x.c.post({});
            semAvisos(sem, 'cadastro sem o campo nome');
            naoContem(sem, '<h1>', 'cadastro sem o campo nome');
            const g = await x.c.get();
            semAvisos(g, 'cadastro sem envio');
            naoContem(g, '<h1>', 'cadastro sem envio');
            naoContem(g, 'Escreva o seu nome.', 'cadastro sem envio');
            const espacos = await x.c.post({ nome: '  Ana  ' });
            semAvisos(espacos);
            contem(espacos, '<h1>hello, Ana</h1>', "cadastro com '  Ana  '");
            const longo = await x.c.post({ nome: 'a'.repeat(5000) });
            semAvisos(longo);
            const m = /<h1>hello, (a*)<\/h1>/.exec(longo.corpo);
            esperar(m !== null && m[1].length === 50, `Com 5000 letras o <h1> devia mostrar exatamente 50; ${m ? `mostrou ${m[1].length}` : 'o <h1> sumiu'}.`);
            const aspas = await x.c.post({ nome: 'x" onfocus="alert(1)' });
            semAvisos(aspas);
            contem(aspas, 'value="x&quot; onfocus=&quot;alert(1)"', 'o nome devolvido ao campo do formulário');
            naoContem(aspas, 'x" onfocus', 'o campo do formulário');
        },
    },
    {
        id: 'php-5-e2-t6',
        rodar: async (x) => {
            await portal(x);
            x.banco.run("INSERT INTO usuarios (id, login, hash) VALUES (9, 'vazio', '')");
            const erros: Array<[string, Record<string, string>]> = [
                ['senha errada', { login: 'ana', senha: 'errada' }],
                ['login inexistente', { login: 'zz', senha: 'segredo' }],
                ['campos vazios', { login: '', senha: '' }],
                ['campos ausentes', {}],
                ['usuário sem senha cadastrada', { login: 'vazio', senha: '' }],
            ];
            const corpos: string[] = [];
            for (const [o_que, campos] of erros) {
                const r = await x.c.post(campos, { acao: 'entrar' });
                semAvisos(r, o_que);
                contem(r, '<p>Login ou senha errados.</p>', o_que);
                semLocation(r, o_que);
                corpos.push(r.corpo);
            }
            esperar(corpos.every((c) => c === corpos[0]), 'Todo erro de login precisa dar exatamente a mesma página (senha errada, login inexistente, campo vazio ou ausente).');
            const painel = await x.c.get({ acao: 'painel' });
            exigirLocation(painel, 'acao=entrar', 'painel depois de logins recusados');
        },
    },
    {
        id: 'php-5-e3-t4',
        rodar: async (x) => {
            await portal(x);
            for (let i = 0; i < 5; i++) {
                const r = await x.c.post({ login: 'ana', senha: `errada${i}` }, { acao: 'entrar' });
                semAvisos(r);
                contem(r, '<p>Login ou senha errados.</p>', `tentativa errada ${i + 1}`);
            }
            const bloqueada = await x.c.post({ login: 'ana', senha: 'segredo' }, { acao: 'entrar' });
            semAvisos(bloqueada);
            contem(bloqueada, '<p>Muitas tentativas. Tente em 15 minutos.</p>', 'sexta tentativa, com a senha certa');
            semLocation(bloqueada, 'sexta tentativa, com a senha certa');
            const painel = await x.c.get({ acao: 'painel' });
            exigirLocation(painel, 'acao=entrar', 'painel depois do bloqueio');
            // o bloqueio é do login: outra pessoa continua entrando
            await entrar(x, 'bruno');
        },
    },
    {
        id: 'php-5-e3-t5',
        rodar: async (x) => {
            await portal(x);
            for (let i = 0; i < 5; i++) await x.c.post({ login: 'ana', senha: `errada${i}` }, { acao: 'entrar' });
            const antes = await x.c.post({ login: 'ana', senha: 'segredo' }, { acao: 'entrar' });
            contem(antes, 'Muitas tentativas', 'antes dos 15 minutos');
            x.c.avancar(16 * 60);
            await entrar(x, 'ana');
            // falhas velhas não contam: 4 erros, 16 minutos, mais 1 erro, e a senha certa ainda entra
            x.c.esquecerCookie();
            x.c.avancar(60 * 60);
            for (let i = 0; i < 4; i++) await x.c.post({ login: 'bruno', senha: `errada${i}` }, { acao: 'entrar' });
            x.c.avancar(16 * 60);
            const uma = await x.c.post({ login: 'bruno', senha: 'errada' }, { acao: 'entrar' });
            contem(uma, '<p>Login ou senha errados.</p>', 'quinta falha, mas as quatro primeiras já expiraram');
            await entrar(x, 'bruno');
        },
    },
    {
        id: 'php-5-e3-t6',
        rodar: async (x) => {
            await portal(x);
            await entrar(x);
            const ataque = `O'Brien "disse"; '); DROP TABLE visitas; --`;
            const r = await x.c.post({ recado: ataque }, { acao: 'livro' });
            semAvisos(r);
            let l: unknown[][];
            try {
                l = x.banco.linhas('SELECT nome, recado FROM visitas');
            } catch {
                throw new Reprovado('A tabela visitas foi apagada: o texto do recado virou comando SQL.');
            }
            esperar(l.length === 1 && l[0][1] === ataque, `O recado devia ficar gravado exatamente como foi digitado; gravado: ${JSON.stringify(l)}.`);
            naoContem(r, ataque, 'o recado na página (falta escapar)');
            await x.c.post({ recado: 'a'.repeat(600) }, { acao: 'livro' });
            const longos = x.banco.linhas("SELECT recado FROM visitas WHERE recado LIKE 'aaa%'");
            esperar(longos.length === 1 && String(longos[0][0]).length === 500, `O recado de 600 letras devia ser gravado com 500; ${longos.length === 1 ? `ficou com ${String(longos[0][0]).length}` : `há ${longos.length} recados assim`}.`);
            const antes = x.banco.linhas('SELECT id FROM visitas').length;
            for (const recado of ['', '   ']) {
                const v = await x.c.post({ recado }, { acao: 'livro' });
                semAvisos(v, `recado='${recado}'`);
            }
            esperar(x.banco.linhas('SELECT id FROM visitas').length === antes, 'Recado vazio ou só com espaços não pode ser gravado.');
        },
    },
];
