"""Ambiente de teste de PHP (estilo 2000) para conferir as soluções no computador.

Cada requisição roda em um processo `php` novo (php_exec.php). O estado (sessões, falhas de login,
relógio) fica em um arquivo JSON, e o banco de mentira é um SQLite em arquivo. Os textos trafegam
como latin1 (cada byte vira um caractere), por isso `u()` converte UTF-8 -> esse formato."""
import json, os, subprocess, tempfile, sqlite3, shutil

AQUI = os.path.dirname(os.path.abspath(__file__))


def u(texto):
    """Texto Python (UTF-8) -> como o corpo aparece: um caractere por byte."""
    return texto.encode('utf-8').decode('latin-1')


class Resposta:
    def __init__(self, d):
        self.corpo = d['corpo']
        self.headers = d['headers']
        self.sql = d['sql']
        self.codigo = d['codigo']
        self.sid = d['sid']
        self.sessao = d['sessao']

    def location(self):
        for h in self.headers:
            if h.lower().startswith('location:'):
                return h.split(':', 1)[1].strip()
        return None

    def sem_avisos(self):
        for marca in ('Notice', 'Warning', 'Deprecated', 'Fatal error', 'Parse error', 'Undefined'):
            if marca in self.corpo:
                return False
        return True


class Mundo:
    def __init__(self, arquivo):
        self.dir = tempfile.mkdtemp(prefix='hello-php-')
        self.arquivo = arquivo
        self.estado = os.path.join(self.dir, 'estado.json')
        self.banco = os.path.join(self.dir, 'banco.sqlite')
        self.sid = None
        self.n = 0
        with open(self.estado, 'w') as f:
            json.dump({'sessoes': {}, 'falhas': {}, 'agora': 1000000, 'db_falha': False}, f)
        sqlite3.connect(self.banco).close()

    def fechar(self):
        shutil.rmtree(self.dir, ignore_errors=True)

    # --- banco e estado
    def sql(self, comando, params=()):
        c = sqlite3.connect(self.banco)
        c.text_factory = bytes   # os textos são bytes ISO-8859-1
        cur = c.execute(comando, params)
        linhas = cur.fetchall()
        c.commit(); c.close()
        return linhas

    def consultar(self, comando, params=()):
        return self.sql(comando, params)

    def mudar_estado(self, **kw):
        with open(self.estado) as f:
            e = json.load(f)
        e.update(kw)
        with open(self.estado, 'w') as f:
            json.dump(e, f)

    def avancar_relogio(self, segundos):
        with open(self.estado) as f:
            e = json.load(f)
        self.mudar_estado(agora=e['agora'] + segundos)

    # --- requisições
    def pedir(self, metodo='GET', get=None, post=None, arquivo=None, sid='auto'):
        self.n += 1
        pedido = os.path.join(self.dir, 'pedido%d.json' % self.n)
        saida = os.path.join(self.dir, 'saida%d.json' % self.n)
        usar = self.sid if sid == 'auto' else sid
        with open(pedido, 'w') as f:
            json.dump({'arquivo': arquivo or self.arquivo, 'estado': self.estado, 'banco': self.banco, 'saida': saida,
                       'metodo': metodo, 'get': get or {}, 'post': post or {}, 'sid': usar}, f)
        p = subprocess.run(['php', os.path.join(AQUI, 'php_exec.php'), pedido], capture_output=True, text=True, timeout=10)
        if not os.path.exists(saida):
            raise RuntimeError('o PHP não terminou: ' + p.stdout[:300] + p.stderr[:300])
        with open(saida) as f:
            r = Resposta(json.load(f))
        r.corpo = r.corpo  # latin1-decodificado
        if sid == 'auto':
            self.sid = r.sid
        return r

    def get(self, get=None, **kw):
        return self.pedir('GET', get=get, **kw)

    def post(self, post=None, get=None, **kw):
        return self.pedir('POST', get=get, post=post, **kw)


class Falhou(Exception):
    pass


def prova(cond, msg):
    if not cond:
        raise Falhou(msg)


def executar(testes, arquivo, ate, extras=None):
    """testes: lista de (id, etapa, fn(mundo)). Devolve o número de falhas e imprime OK/FALHOU."""
    falhas = 0
    for tid, etapa, fn in testes:
        if etapa > ate:
            continue
        m = Mundo(arquivo)
        try:
            fn(m)
            print('OK ' + tid)
        except Exception as e:  # noqa
            falhas += 1
            print('FALHOU %s: %s' % (tid, e))
        finally:
            m.fechar()
    return falhas
