import sys
from php_cli import executar, prova, u

def preparar(m, recados=()):
    m.sql('CREATE TABLE visitas (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT, recado TEXT)')
    for n, t in recados:
        m.sql('INSERT INTO visitas (nome, recado) VALUES (?, ?)', (n.encode('latin1') if isinstance(n, str) else n, t.encode('latin1') if isinstance(t, str) else t))

def pos(corpo, *partes):
    i = -1
    for p in partes:
        j = corpo.find(p, i + 1)
        if j < 0: return False
        i = j
    return True

def e1t1(m):
    preparar(m, [('Bia', 'oi'), ('xX_zoeiro_Xx', 'kkk'), ('Caio', 'tchau')]); r = m.get()
    prova(pos(r.corpo, 'Caio', 'xX_zoeiro_Xx', 'Bia') and 'tchau' in r.corpo, 'devia mostrar do mais novo para o mais velho')
def e1t2(m):
    preparar(m, [('Bia', '<script>document.body.innerHTML = "fui eu"</script>')]); r = m.get()
    prova('&lt;script&gt;' in r.corpo and '<script' not in r.corpo, 'o script devia virar texto')
def e1t3(m):
    preparar(m, [('<i>x</i>', 'oi')]); r = m.get(); prova('&lt;i&gt;x&lt;/i&gt;' in r.corpo, 'o nome devia ser escapado')
def e2t1(m):
    preparar(m, [('a', '<img src=x onerror=alert(1)>'), ('b', '"onmouseover="alert(1)')]); r = m.get()
    prova('&lt;img' in r.corpo and '&quot;onmouseover' in r.corpo and '<img' not in r.corpo, 'imagem/aspas devem virar texto')
def e2t2(m):
    preparar(m, [('a', 'a & b'), ('b', '5 &amp; 6')]); r = m.get()
    prova('a &amp; b' in r.corpo and '5 &amp;amp; 6' in r.corpo, 'o & devia ser escapado uma vez só: ' + r.corpo)
def e2t3(m):
    preparar(m, [('a', 'linha1\r\nlinha2')]); r = m.get(); prova('linha1<br />' in r.corpo and 'linha2' in r.corpo.split('linha1<br />', 1)[1], 'faltou <br />')
def e2t4(m):
    preparar(m); r = m.get(); prova(u('<p>Ninguém escreveu ainda.</p>') in r.corpo and r.sem_avisos(), 'livro vazio: ' + r.corpo)
def e3t1(m):
    preparar(m); ataque = "'); DROP TABLE visitas; --"
    r = m.post({'nome': 'Bia', 'recado': ataque})
    linhas = m.consultar('SELECT nome, recado FROM visitas')
    prova(len(linhas) == 1 and linhas[0][1].decode('latin1') == ataque, 'devia gravar exatamente o que foi digitado: %r' % (linhas,))
    prova('&#039;); DROP TABLE' in r.corpo or '&#39;); DROP TABLE' in r.corpo, 'devia aparecer escapado: ' + r.corpo)
def e3t2(m):
    preparar(m)
    m.post({'nome': 'Bia', 'recado': 'a' * 600})
    l = m.consultar('SELECT recado FROM visitas'); prova(len(l) == 1 and len(l[0][0]) == 500, 'devia gravar 500 letras: %r' % [len(x[0]) for x in l])
    r1 = m.post({'nome': '', 'recado': 'oi'}); r2 = m.post({'nome': 'Bia', 'recado': '   '})
    ok = u('<p>Preencha o nome e o recado.</p>')
    prova(ok in r1.corpo and ok in r2.corpo, 'devia recusar')
    prova(len(m.consultar('SELECT id FROM visitas')) == 1, 'não devia gravar os vazios')
def e3t3(m):
    preparar(m, [('n%d' % i, 'r%d' % i) for i in range(1, 26)])
    def nomes(r): return [x for x in ['n%d' % i for i in range(1, 26)] if '<b>%s</b>' % x in r.corpo]
    p1 = m.get(get={'pagina': '1'}); prova(nomes(p1) == ['n%d' % i for i in range(16, 26)], '1: ' + str(nomes(p1)))
    p2 = m.get(get={'pagina': '2'}); prova(sorted(nomes(p2)) == sorted('n%d' % i for i in range(6, 16)), '2: ' + str(nomes(p2)))
    p3 = m.get(get={'pagina': '3'}); prova(sorted(nomes(p3)) == sorted('n%d' % i for i in range(1, 6)), '3: ' + str(nomes(p3)))
    p4 = m.get(get={'pagina': '4'}); prova('<p>Página inexistente.</p>' in p4.corpo.encode('latin1').decode('utf8'), '4')
    for v in ('abc', '-1'):
        r = m.get(get={'pagina': v}); prova(nomes(r) == ['n%d' % i for i in range(16, 26)] and r.sem_avisos(), 'página %s devia ser a 1' % v)
    r = m.get(get={'pagina': '9999'}); prova('Página inexistente' in r.corpo.encode('latin1').decode('utf8') and r.sem_avisos(), '9999')

TESTES = [('php-3-e1-t1', 1, e1t1), ('php-3-e1-t2', 1, e1t2), ('php-3-e1-t3', 1, e1t3),
          ('php-3-e2-t1', 2, e2t1), ('php-3-e2-t2', 2, e2t2), ('php-3-e2-t3', 2, e2t3), ('php-3-e2-t4', 2, e2t4),
          ('php-3-e3-t1', 3, e3t1), ('php-3-e3-t2', 3, e3t2), ('php-3-e3-t3', 3, e3t3)]
if __name__ == '__main__':
    sys.exit(1 if executar(TESTES, sys.argv[1], int(sys.argv[2])) else 0)
