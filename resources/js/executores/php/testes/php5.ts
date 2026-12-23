import type { Contexto, TestePhp } from './apoio';
import { contem, esperar, exigirLocation, hashDe, naoContem, q, semAvisos } from './apoio';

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
];
