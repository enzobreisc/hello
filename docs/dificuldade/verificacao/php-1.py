import sys
from php_cli import executar, prova, u

def corpo_post(m, nome):
    return m.post({'nome': nome})

def e1t1(m):
    r = m.post({'nome': 'Ana'}); prova('<h1>hello, Ana</h1>' in r.corpo, 'faltou <h1>hello, Ana</h1>')
def e1t2(m):
    r = m.post({'nome': 'Ana'}); prova('<form' in r.corpo and 'name="nome"' in r.corpo, 'o formulário não voltou')
def e1t3(m):
    r = m.post({'nome': '  Ana  '}); prova('<h1>hello, Ana</h1>' in r.corpo, 'trim não aplicado')
def e2t1(m):
    for v in ('', '   '):
        r = m.post({'nome': v})
        prova('<p>Escreva o seu nome.</p>' in r.corpo.encode('latin1').decode('utf8') and '<h1>' not in r.corpo, 'vazio mal tratado: %r' % v)
def e2t2(m):
    r = m.post({}); prova('<h1>' not in r.corpo, 'POST sem campo não devia cumprimentar')
    prova(r.sem_avisos(), 'aviso do PHP: ' + r.corpo[:200])
    g = m.get(); prova('<form' in g.corpo and '<h1>' not in g.corpo and 'Escreva' not in g.corpo, 'GET devia mostrar só o formulário')
    prova(g.sem_avisos(), 'aviso do PHP no GET: ' + g.corpo[:200])
def e2t3(m):
    r = m.post({'nome': 'Jos\xe9'}); prova('<h1>hello, Jos\xe9</h1>' in r.corpo, 'o acento se perdeu: %r' % r.corpo[:80])
def e3t1(m):
    r = m.post({'nome': '<b>Ana</b>'}); prova('&lt;b&gt;Ana&lt;/b&gt;' in r.corpo and '<b>Ana' not in r.corpo, 'etiqueta não virou texto')
def e3t2(m):
    r = m.post({'nome': 'x" onfocus="alert(1)'})
    prova('value="x&quot; onfocus=&quot;alert(1)"' in r.corpo, 'aspas escaparam do campo: ' + r.corpo)
def e3t3(m):
    r = m.post({'nome': 'a' * 5000}); prova('<h1>hello, ' + 'a' * 50 + '</h1>' in r.corpo, 'o nome devia ter 50 letras')

TESTES = [('php-1-e1-t1', 1, e1t1), ('php-1-e1-t2', 1, e1t2), ('php-1-e1-t3', 1, e1t3),
          ('php-1-e2-t1', 2, e2t1), ('php-1-e2-t2', 2, e2t2), ('php-1-e2-t3', 2, e2t3),
          ('php-1-e3-t1', 3, e3t1), ('php-1-e3-t2', 3, e3t2), ('php-1-e3-t3', 3, e3t3)]
if __name__ == '__main__':
    sys.exit(1 if executar(TESTES, sys.argv[1], int(sys.argv[2])) else 0)
