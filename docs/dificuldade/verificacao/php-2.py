import sys, os, subprocess
from php_cli import executar, prova, u

def hash_de(senha):
    return subprocess.run(['php', '-r', 'echo crypt($argv[1], $argv[2]);', senha, '$1$abcdefgh$'], capture_output=True, text=True).stdout

def preparar(m, hash_ana=None, extras=()):
    m.sql('CREATE TABLE usuarios (id INTEGER PRIMARY KEY, login TEXT, hash TEXT)')
    m.sql('INSERT INTO usuarios (id, login, hash) VALUES (7, ?, ?)', ('ana', hash_ana or hash_de('segredo')))
    for i, (l, h) in enumerate(extras):
        m.sql('INSERT INTO usuarios (id, login, hash) VALUES (?, ?, ?)', (20 + i, l, h))

def tentar(m, login, senha):
    return m.post({'login': login, 'senha': senha})

ERRADO = u('<p>Login ou senha errados.</p>')

def e1t1(m):
    preparar(m); r = tentar(m, 'ana', 'segredo')
    prova(r.location() == 'painel.php', 'esperado Location: painel.php, veio %r' % r.headers)
    prova(r.sessao and str(r.sessao.get('id')) == '7', 'o id da Ana devia estar na sessão: %r' % r.sessao)
def e1t2(m):
    preparar(m); r = tentar(m, 'ana', 'errada')
    prova(ERRADO in r.corpo and r.location() is None, 'devia recusar com a mensagem: %r' % r.corpo[:100])
def e1t3(m):
    preparar(m); r = tentar(m, 'ana', 'segredo'); prova(r.location() == 'painel.php', 'devia entrar só com o hash')
def e2t1(m):
    preparar(m); a = tentar(m, 'ana', 'errada'); b = tentar(m, 'zz', 'segredo')
    prova(a.corpo == b.corpo and ERRADO in b.corpo, 'login inexistente devia ter o mesmo corpo da senha errada')
def e2t2(m):
    preparar(m); r = tentar(m, '', '')
    prova(ERRADO in r.corpo and r.location() is None, 'vazio com vazio não entra')
def e2t3(m):
    preparar(m); r = m.post({})
    prova(ERRADO in r.corpo and r.sem_avisos(), 'campos ausentes: ' + r.corpo[:150])
def e2t4(m):
    preparar(m, extras=[('vazio', '')]); r = tentar(m, 'vazio', '')
    prova(ERRADO in r.corpo and r.location() is None, 'hash vazio não pode liberar')
    prova(r.sem_avisos(), 'aviso do PHP: ' + r.corpo[:150])
def e3t1(m):
    preparar(m)
    for i in range(5): tentar(m, 'ana', 'errada')
    r = tentar(m, 'ana', 'segredo')
    prova(u('<p>Muitas tentativas. Tente em 15 minutos.</p>') in r.corpo and r.location() is None, 'o 6º devia ser bloqueado: ' + r.corpo[:100])
def e3t2(m):
    preparar(m)
    for i in range(5): tentar(m, 'ana', 'errada')
    m.avancar_relogio(16 * 60)
    r = tentar(m, 'ana', 'segredo'); prova(r.location() == 'painel.php', 'depois de 16 min devia entrar: ' + r.corpo[:100])
def e3t3(m):
    preparar(m)
    d = os.path.dirname(m.arquivo)
    sair = os.path.join(d, 'sair.php'); prova(os.path.exists(sair), 'falta o sair.php')
    painel = os.path.join(m.dir, 'painel.php')
    open(painel, 'w').write('<?php session_start(); echo isset($id) ? "logado" : "visitante"; ?>')
    r = tentar(m, 'ana', 'segredo'); prova(r.location() == 'painel.php', 'não entrou')
    p = m.get(arquivo=painel); prova('logado' in p.corpo, 'o painel devia ver o login')
    s = m.get(arquivo=sair); prova(s.location() == 'hello.php', 'sair.php devia ir para hello.php: %r' % s.headers)
    sid_velho = m.sid
    p2 = m.get(arquivo=painel, sid=sid_velho); prova('visitante' in p2.corpo, 'depois de sair, o painel não pode achar o id')

TESTES = [('php-2-e1-t1', 1, e1t1), ('php-2-e1-t2', 1, e1t2), ('php-2-e1-t3', 1, e1t3),
          ('php-2-e2-t1', 2, e2t1), ('php-2-e2-t2', 2, e2t2), ('php-2-e2-t3', 2, e2t3), ('php-2-e2-t4', 2, e2t4),
          ('php-2-e3-t1', 3, e3t1), ('php-2-e3-t2', 3, e3t2), ('php-2-e3-t3', 3, e3t3)]
if __name__ == '__main__':
    sys.exit(1 if executar(TESTES, sys.argv[1], int(sys.argv[2])) else 0)
