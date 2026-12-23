import sys, subprocess
from php_cli import executar, prova, u

ENTRAR = 'hello.php?acao=entrar'

def hash_de(senha):
    return subprocess.run(['php', '-r', 'echo crypt($argv[1], $argv[2]);', senha, '$1$abcdefgh$'], capture_output=True, text=True).stdout

def preparar(m, recados=()):
    m.sql('CREATE TABLE usuarios (id INTEGER PRIMARY KEY, login TEXT, hash TEXT)')
    h = hash_de('segredo')
    m.sql('INSERT INTO usuarios VALUES (1, ?, ?)', ('ana', h)); m.sql('INSERT INTO usuarios VALUES (2, ?, ?)', ('bruno', h))
    m.sql('CREATE TABLE pedidos (numero INTEGER, cliente_id INTEGER, total TEXT)')
    for n, c, t in [(101, 1, '80,00'), (102, 2, '35,50'), (105, 1, '15,00')]: m.sql('INSERT INTO pedidos VALUES (?, ?, ?)', (n, c, t))
    m.sql('CREATE TABLE visitas (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT, recado TEXT)')
    for n, t in recados: m.sql('INSERT INTO visitas (nome, recado) VALUES (?, ?)', (n.encode('latin1'), t.encode('latin1')))

def entrar(m, login='ana'):
    return m.pedir('POST', get={'acao': 'entrar'}, post={'login': login, 'senha': 'segredo'})

def e1t1(m):
    preparar(m); r = m.post({'nome': '<b>Ana</b>'})
    prova('<h1>hello, &lt;b&gt;Ana&lt;/b&gt;</h1>' in r.corpo, 'cadastro: ' + r.corpo)
def e1t2(m):
    preparar(m); r = entrar(m)
    prova(r.location() == 'hello.php?acao=painel', 'Location do login: %r' % r.headers)
    p = m.get({'acao': 'painel'}); prova('Você entrou como ana.' in p.corpo.encode('latin1').decode('latin1') or u('Você entrou como ana.') in p.corpo, 'painel: ' + p.corpo)
def e1t3(m):
    preparar(m, [('Bia', '<script>x</script>')]); r = m.get({'acao': 'livro'})
    prova('&lt;script&gt;' in r.corpo and '<script' not in r.corpo, 'livro: ' + r.corpo)
def e2t1(m):
    preparar(m)
    for a in ('painel', 'pedidos'):
        r = m.pedir('GET', get={'acao': a}, sid=None)
        prova(r.location() == ENTRAR, '%s sem login: %r' % (a, r.headers))
        prova('Painel' not in r.corpo and 'Pedido' not in r.corpo, a + ' vazou conteúdo: ' + r.corpo)
def e2t2(m):
    preparar(m); entrar(m); r = m.get({'acao': 'pedidos'})
    prova('Pedido 101' in r.corpo and 'Pedido 105' in r.corpo and 'Pedido 102' not in r.corpo, 'pedidos da Ana: ' + r.corpo)
def e2t3(m):
    preparar(m)
    for a in ('', 'entrar', 'painel', 'pedidos', 'livro', 'sair', 'x'):
        for metodo in ('GET', 'POST'):
            r = m.pedir(metodo, get={'acao': a} if a else {}, post={}, sid=None)
            prova(r.sem_avisos(), 'aviso em acao=%r %s: %s' % (a, metodo, r.corpo[:200]))
def e2t4(m):
    preparar(m); r = m.get({'acao': 'admin'})
    prova(r.codigo == 404 and u('<p>Página não encontrada.</p>') in r.corpo, '404: %r %r' % (r.codigo, r.corpo))
def e3t1(m):
    preparar(m); entrar(m); r = m.post({'cliente': 'Bruno', 'cliente_id': '2'}, get={'acao': 'pedidos'})
    prova('Pedido 101' in r.corpo and 'Pedido 102' not in r.corpo, 'campos do formulário decidiram: ' + r.corpo)
def e3t2(m):
    preparar(m); entrar(m)
    m.post({'nome': 'Bruno', 'recado': 'oi'}, get={'acao': 'livro'})
    linhas = m.consultar('SELECT nome, recado FROM visitas')
    prova(linhas == [(b'ana', b'oi')], 'autor gravado: %r' % linhas)
    r = m.pedir('POST', get={'acao': 'livro'}, post={'recado': 'anonimo'}, sid=None)
    prova(r.location() == ENTRAR, 'sem login devia ir para o login: %r' % r.headers)
    prova(m.consultar('SELECT COUNT(*) FROM visitas')[0][0] == 1, 'gravou sem login')
def e3t3(m):
    preparar(m); resp = [m.get(), entrar(m)]; sid = m.sid
    resp.append(m.get({'acao': 'painel'}))
    s = m.get({'acao': 'sair'}); resp.append(s)
    prova(s.location() == 'hello.php', 'sair devia voltar para hello.php: %r' % s.headers)
    r = m.pedir('GET', get={'acao': 'painel'}, sid=sid); resp.append(r)
    prova(r.location() == ENTRAR, 'cookie velho ainda vale: %r %r' % (r.headers, r.corpo))
    for x in resp:
        prova(any(h.lower().startswith('content-type:') and 'charset=iso-8859-1' in h.lower() for h in x.headers), 'sem charset: %r' % x.headers)

TESTES = [('php-5-e1-t1', 1, e1t1), ('php-5-e1-t2', 1, e1t2), ('php-5-e1-t3', 1, e1t3),
          ('php-5-e2-t1', 2, e2t1), ('php-5-e2-t2', 2, e2t2), ('php-5-e2-t3', 2, e2t3), ('php-5-e2-t4', 2, e2t4),
          ('php-5-e3-t1', 3, e3t1), ('php-5-e3-t2', 3, e3t2), ('php-5-e3-t3', 3, e3t3)]
if __name__ == '__main__':
    sys.exit(1 if executar(TESTES, sys.argv[1], int(sys.argv[2])) else 0)
