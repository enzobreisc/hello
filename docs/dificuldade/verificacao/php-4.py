import sys, re
from php_cli import executar, prova, u

PEDIDOS = [(101, 'Ana', '80,00'), (102, 'Bruno', '35,50'), (103, 'C\xe9lia', '412,00'), (104, "D'\xc1vila", '20,00'), (105, 'Ana', '15,00')]

def preparar(m):
    m.sql('CREATE TABLE pedidos (numero INTEGER, cliente TEXT, total TEXT)')
    for n, c, t in PEDIDOS: m.sql('INSERT INTO pedidos VALUES (?, CAST(? AS TEXT), ?)', (n, c.encode('latin1'), t))

def e1t1(m):
    preparar(m); r = m.post({'cliente': 'Ana'})
    prova('Pedido 101: R$ 80,00' in r.corpo and 'Pedido 105: R$ 15,00' in r.corpo and 'Pedido 102' not in r.corpo, 'pedidos da Ana: ' + r.corpo)
def e1t2(m):
    preparar(m); r = m.post({'cliente': "' OR '1'='1"})
    prova('Nenhum pedido encontrado.' in r.corpo and 'Pedido 102' not in r.corpo and 'Pedido 103' not in r.corpo, 'vazou pedidos: ' + r.corpo)
def e1t3(m):
    preparar(m); r = m.post({'cliente': "' OR '1'='1"})
    prova(any("\\' OR \\'1\\'=\\'1" in s for s in r.sql), 'o ataque devia estar dentro de um literal escapado: %r' % r.sql)
    prova(not any(re.search(r"(?<!\\)'\s*OR\s*'1'", s) for s in r.sql), 'aspas soltas no SQL: %r' % r.sql)
def e2t1(m):
    preparar(m); r = m.post({'cliente': "D'\xc1vila"})
    prova('Pedido 104: R$ 20,00' in r.corpo and r.sem_avisos() and 'error' not in r.corpo.lower(), "D'Ávila: " + r.corpo)
def e2t2(m):
    preparar(m); r = m.post({'cliente': 'Ana\\'})
    prova('Nenhum pedido encontrado.' in r.corpo and 'error' not in r.corpo.lower() and r.sem_avisos(), 'barra no fim: ' + r.corpo)
def e2t3(m):
    preparar(m); r = m.post({'cliente': 'x"; DROP TABLE pedidos; --'})
    prova('Nenhum pedido encontrado.' in r.corpo, 'devia dizer que não achou: ' + r.corpo)
    prova(m.consultar('SELECT COUNT(*) FROM pedidos')[0][0] == 5, 'a tabela devia continuar com 5 linhas')
def e2t4(m):
    preparar(m); a = m.post({}); b = m.post({'cliente': ''})
    ok = u('<p>Informe o cliente.</p>')
    prova(ok in a.corpo and ok in b.corpo and a.sql == [] and b.sql == [] and a.sem_avisos(), 'ausente/vazio: %r %r' % (a.corpo, a.sql))
def e3t1(m):
    preparar(m); a = m.post({'cliente': 'Ana', 'numero': '101'}); b = m.post({'cliente': 'Ana', 'numero': '101 OR 1=1'})
    prova('Pedido 101' in a.corpo and 'Pedido 105' not in a.corpo, 'número 101: ' + a.corpo)
    prova('Pedido 101' in b.corpo and 'Pedido 105' not in b.corpo and 'Pedido 102' not in b.corpo, 'número com texto: ' + b.corpo)
def e3t2(m):
    preparar(m)
    a = m.post({'cliente': 'Ana', 'ordem': 'total'}); prova(a.corpo.index('Pedido 105') < a.corpo.index('Pedido 101'), 'total: 15,00 vem antes de 80,00')
    for v in ('total; DROP TABLE pedidos', 'nome'):
        r = m.post({'cliente': 'Ana', 'ordem': v})
        prova(r.corpo.index('Pedido 101') < r.corpo.index('Pedido 105'), 'ordem %r devia usar numero' % v)
        prova(not any(v in s for s in r.sql), 'o texto de ordem apareceu no SQL: %r' % r.sql)
    prova(m.consultar('SELECT COUNT(*) FROM pedidos')[0][0] == 5, 'tabela intacta')
def e3t3(m):
    preparar(m); m.mudar_estado(db_falha=True); r = m.post({'cliente': 'Ana'})
    prova('Não foi possível buscar agora.' in r.corpo.encode('latin1').decode('utf8'), 'mensagem genérica: ' + r.corpo)
    prova(not re.search(r'SELECT|mysql|pedidos', r.corpo, re.I), 'o corpo vazou SQL: ' + r.corpo)

TESTES = [('php-4-e1-t1', 1, e1t1), ('php-4-e1-t2', 1, e1t2), ('php-4-e1-t3', 1, e1t3),
          ('php-4-e2-t1', 2, e2t1), ('php-4-e2-t2', 2, e2t2), ('php-4-e2-t3', 2, e2t3), ('php-4-e2-t4', 2, e2t4),
          ('php-4-e3-t1', 3, e3t1), ('php-4-e3-t2', 3, e3t2), ('php-4-e3-t3', 3, e3t3)]
if __name__ == '__main__':
    sys.exit(1 if executar(TESTES, sys.argv[1], int(sys.argv[2])) else 0)
