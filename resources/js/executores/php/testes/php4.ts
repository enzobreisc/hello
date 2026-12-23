import type { Contexto, TestePhp } from './apoio';
import { contem, esperar, lerLiteralMySql, naoContem, Reprovado, semAvisos } from './apoio';

function pedidos(x: Contexto): void {
    x.banco.run(`INSERT INTO pedidos (numero, cliente, total, cliente_id) VALUES
      (101, 'Ana', '80,00', 1), (102, 'Bruno', '35,50', 2), (103, 'Célia', '412,00', 3), (104, 'D''Ávila', '20,00', 4), (105, 'Ana', '15,00', 1)`);
}


export const PHP4: TestePhp[] = [
    {
        id: 'php-4-e1-t1',
        rodar: async (x) => {
            pedidos(x);
            const r = await x.c.post({ cliente: 'Ana' });
            semAvisos(r);
            contem(r, 'Pedido 101: R$ 80,00', 'cliente Ana');
            contem(r, 'Pedido 105: R$ 15,00', 'cliente Ana');
            esperar(!/Pedido 10[234]/.test(r.corpo), 'A busca por Ana mostrou pedido de outro cliente.');
        },
    },
    {
        id: 'php-4-e1-t2',
        rodar: async (x) => {
            pedidos(x);
            const r = await x.c.post({ cliente: "' OR '1'='1" });
            semAvisos(r);
            contem(r, 'Nenhum pedido encontrado.', "cliente=' OR '1'='1");
            esperar(!/Pedido 10\d/.test(r.corpo), "A injeção ' OR '1'='1 mostrou pedidos de outros clientes.");
        },
    },
    {
        id: 'php-4-e1-t3',
        rodar: async (x) => {
            pedidos(x);
            const ataque = "' OR '1'='1";
            const r = await x.c.post({ cliente: ataque });
            esperar(r.sql.length >= 1, 'Nenhum comando SQL foi enviado ao banco.');
            const sql = r.sql[0];
            const m = /cliente\s*=\s*/i.exec(sql);
            esperar(m !== null, `Não achei a condição cliente = ... no SQL: ${sql.slice(0, 120)}`);
            const l = lerLiteralMySql(sql, (m as RegExpExecArray).index + (m as RegExpExecArray)[0].length);
            esperar(l !== null && l.valor === ataque, `O texto do cliente devia entrar no SQL dentro de um literal escapado (com mysql_escape_string). SQL enviado: ${sql.replace(/\s+/g, ' ').slice(0, 140)}`);
        },
    },
    {
        id: 'php-4-e2-t1',
        rodar: async (x) => {
            pedidos(x);
            const r = await x.c.post({ cliente: "D'Ávila" });
            semAvisos(r);
            contem(r, 'Pedido 104: R$ 20,00', "cliente D'Ávila");
            naoContem(r, 'Não foi possível', "cliente D'Ávila (erro de SQL)");
        },
    },
    {
        id: 'php-4-e2-t2',
        rodar: async (x) => {
            pedidos(x);
            const r = await x.c.post({ cliente: 'Ana\\' });
            semAvisos(r);
            contem(r, 'Nenhum pedido encontrado.', 'cliente terminado em barra');
            naoContem(r, 'Não foi possível', 'cliente terminado em barra (erro de SQL: a barra comeu a aspa)');
        },
    },
    {
        id: 'php-4-e2-t3',
        rodar: async (x) => {
            pedidos(x);
            const r = await x.c.post({ cliente: 'x"; DROP TABLE pedidos; --' });
            semAvisos(r);
            contem(r, 'Nenhum pedido encontrado.', 'comando escondido');
            let n: number;
            try {
                n = x.banco.linhas('SELECT numero FROM pedidos').length;
            } catch {
                throw new Reprovado('A tabela pedidos foi apagada.');
            }
            esperar(n === 5, `A tabela pedidos devia continuar com 5 linhas e tem ${n}.`);
        },
    },
    {
        id: 'php-4-e2-t4',
        rodar: async (x) => {
            pedidos(x);
            const a = await x.c.post({});
            semAvisos(a, 'POST sem cliente');
            contem(a, '<p>Informe o cliente.</p>', 'POST sem cliente');
            const b = await x.c.post({ cliente: '' });
            contem(b, '<p>Informe o cliente.</p>', "POST cliente=''");
            esperar(a.sql.length === 0 && b.sql.length === 0, 'Sem cliente nenhum SQL devia ir ao banco, mas foi enviado: ' + [...a.sql, ...b.sql][0]);
        },
    },
    {
        id: 'php-4-e3-t1',
        rodar: async (x) => {
            pedidos(x);
            const a = await x.c.post({ cliente: 'Ana', numero: '101' });
            semAvisos(a);
            contem(a, 'Pedido 101', 'numero=101');
            esperar(!a.corpo.includes('Pedido 105'), 'numero=101 devia mostrar só o pedido 101.');
            const b = await x.c.post({ cliente: 'Ana', numero: '101 OR 1=1' });
            semAvisos(b);
            contem(b, 'Pedido 101', "numero='101 OR 1=1'");
            esperar(!b.corpo.includes('Pedido 105') && !b.sql.some((s) => /OR 1=1/i.test(s)), "numero='101 OR 1=1' entrou no SQL como texto: o número precisa passar por (int).");
        },
    },
    {
        id: 'php-4-e3-t2',
        rodar: async (x) => {
            pedidos(x);
            const posicao = (corpo: string) => [corpo.indexOf('Pedido 101'), corpo.indexOf('Pedido 105')];
            const t = await x.c.post({ cliente: 'Ana', ordem: 'total' });
            semAvisos(t);
            const [a1, a2] = posicao(t.corpo);
            esperar(a1 >= 0 && a2 >= 0 && a2 < a1, 'ordem=total devia ordenar pelo total (o pedido 105, de R$ 15,00, vem antes do 101).');
            for (const ordem of ['total; DROP TABLE pedidos', 'nome']) {
                const r = await x.c.post({ cliente: 'Ana', ordem });
                semAvisos(r, `ordem=${ordem}`);
                const [p1, p2] = posicao(r.corpo);
                esperar(p1 >= 0 && p1 < p2, `ordem='${ordem}' devia cair na ordem padrão (por numero).`);
                esperar(!r.sql.some((s) => s.toLowerCase().includes(ordem.toLowerCase().split(';')[0] === 'total' ? 'drop' : 'order by nome')), `O texto digitado em ordem ('${ordem}') não pode ir ao SQL: só nomes de uma lista fixa.`);
            }
            esperar(x.banco.linhas('SELECT numero FROM pedidos').length === 5, 'A tabela pedidos foi alterada.');
        },
    },
    {
        id: 'php-4-e3-t3',
        rodar: async (x) => {
            pedidos(x);
            x.banco.falhar = true;
            const r = await x.c.post({ cliente: 'Ana' });
            semAvisos(r);
            contem(r, '<p>Não foi possível buscar agora.</p>', 'banco fora do ar');
            const m = /select|mysql|pedidos/i.exec(r.corpo);
            esperar(m === null, `A página não pode vazar detalhes do banco; achei "${m?.[0]}" na resposta.`);
        },
    },
];

