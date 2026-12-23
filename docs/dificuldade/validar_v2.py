#!/usr/bin/env python3
"""Valida o conteúdo dos modos Fácil e Difícil das tarefas da versão 2 (c-1..5, php-1..5, js-1..5).

Confere:
  1. o esquema de docs/dificuldade/<id>.json e de docs/dificuldade/guias/<c|php|js>.json;
  2. três códigos por tarefa (codigo_inicial fácil e difícil, solucao_comentada), lacunas `____` no fácil;
  3. que nenhum passo guiado entrega a solução (inteira, ou mais da metade das linhas) e que o código
     inicial do Difícil é menor que o do Normal;
  4. anacronismos (C com //, PHP com PDO/password_hash, JavaScript com async/await);
  5. que cada solução comentada passa nos testes da sua etapa e das anteriores (compila e roda C com cc,
     PHP com php e JavaScript com node; se a ferramenta não existe, avisa e pula).

Uso: python3 docs/dificuldade/validar_v2.py [--rapido] [id ...]      (--rapido pula a execução)
"""
import json, os, re, subprocess, sys, tempfile, shutil

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(os.path.dirname(AQUI))
IDS = ['c-%d' % i for i in range(1, 6)] + ['php-%d' % i for i in range(1, 6)] + ['js-%d' % i for i in range(1, 6)]
EXT = {'c': 'c', 'php': 'php', 'js': 'js'}
erros, avisos = [], []


def erro(i, msg): erros.append('%s: %s' % (i, msg))
def aviso(i, msg): avisos.append('%s: %s' % (i, msg))


def carregar(caminho):
    with open(caminho, encoding='utf-8') as f:
        return json.load(f)


# ---------------------------------------------------------------- limpeza de código
def sem_comentarios(cod, lang):
    cod = re.sub(r'/\*.*?\*/', '', cod, flags=re.S)
    if lang in ('php', 'js'):
        cod = re.sub(r'(?m)(^|\s)//.*$', '', cod)
    if lang == 'php':
        cod = re.sub(r'<!--.*?-->', '', cod, flags=re.S)
    return cod


def linhas_significativas(cod, lang):
    saida = []
    for l in sem_comentarios(cod, lang).splitlines():
        n = re.sub(r'\s+', ' ', l.strip())
        if len(n) >= 12 and not re.fullmatch(r'[\W]*', n):
            saida.append(n)
    return saida


def norm(t): return re.sub(r'\s+', ' ', t)


# ---------------------------------------------------------------- esquema
def checar_tarefa(i, d, tar):
    lang = i.split('-')[0]
    if d.get('id') != i: erro(i, 'campo id diferente do nome do arquivo')
    f, h = d.get('facil'), d.get('dificil')
    if not isinstance(f, dict) or not isinstance(h, dict):
        return erro(i, 'faltam as chaves facil e/ou dificil')
    for k in ('visao_geral', 'pre_requisitos', 'codigo_inicial', 'passos', 'erros_comuns', 'glossario', 'solucao_comentada'):
        if k not in f: erro(i, 'facil.%s ausente' % k)
    for k in ('codigo_inicial', 'desafio_extra', 'restricoes', 'pontos_extra'):
        if k not in h: erro(i, 'dificil.%s ausente' % k)
    if erros and any(e.startswith(i + ': facil.') or e.startswith(i + ': dificil.') for e in erros): return
    if not 3 <= len(f['visao_geral'].splitlines()) + f['visao_geral'].count('. ') <= 12 and len(f['visao_geral']) < 80:
        erro(i, 'visao_geral curta demais')
    if not f['pre_requisitos'] or not all(isinstance(x, str) for x in f['pre_requisitos']): erro(i, 'pre_requisitos vazio')
    for nome, arr in (('facil.codigo_inicial', f['codigo_inicial']), ('facil.solucao_comentada', f['solucao_comentada']),
                      ('dificil.codigo_inicial', h['codigo_inicial'])):
        if not (isinstance(arr, list) and len(arr) == 3): erro(i, '%s precisa de exatamente 3 códigos' % nome)
    if len(f['codigo_inicial']) == 3:
        for k, c in enumerate(f['codigo_inicial']):
            if '____' not in c: erro(i, 'facil.codigo_inicial[%d] sem lacuna ____' % k)
            if lang == 'c' and re.search(r'(?m)(^|\s)//', c): erro(i, 'facil.codigo_inicial[%d]: // não existe em C89' % k)
    if len(f['solucao_comentada']) == 3:
        for k, c in enumerate(f['solucao_comentada']):
            if '____' in c: erro(i, 'solucao_comentada[%d] com lacuna' % k)
            if len(c.splitlines()) < 4: erro(i, 'solucao_comentada[%d] curta demais' % k)
    # passos
    por_etapa = {1: [], 2: [], 3: []}
    for p in f['passos']:
        for k in ('etapa', 'titulo', 'explicacao', 'exemplo_minimo'):
            if k not in p: erro(i, 'passo sem %s: %r' % (k, p.get('titulo')))
        if p.get('etapa') in por_etapa: por_etapa[p['etapa']].append(p)
        else: erro(i, 'passo com etapa inválida: %r' % p.get('etapa'))
    for e, ps in por_etapa.items():
        if len(ps) < 3: erro(i, 'etapa %d com menos de 3 passos guiados' % e)
    if len(f['erros_comuns']) < 4: erro(i, 'poucos erros_comuns (mínimo 4)')
    for ec in f['erros_comuns']:
        for k in ('padrao', 'sintoma', 'causa', 'como_corrigir'):
            if not ec.get(k): erro(i, 'erros_comuns sem %s' % k)
    if len(f['glossario']) < 5: erro(i, 'glossario com menos de 5 termos')
    for g in f['glossario']:
        if not g.get('termo') or not g.get('definicao'): erro(i, 'glossario mal formado')
    # difícil
    r = h['restricoes']
    if not isinstance(r, dict) or not isinstance(r.get('max_tentativas_por_etapa'), int) or r['max_tentativas_por_etapa'] < 1:
        erro(i, 'dificil.restricoes.max_tentativas_por_etapa inválido')
    if lang not in r or not isinstance(r[lang], dict) or not r[lang]: erro(i, 'dificil.restricoes.%s ausente' % lang)
    if not isinstance(h['pontos_extra'], int) or h['pontos_extra'] <= 0: erro(i, 'pontos_extra deve ser inteiro positivo')
    if len(h['desafio_extra']) < 30: erro(i, 'desafio_extra curto demais')
    if len(h['codigo_inicial']) == 3 and tar:
        for k, c in enumerate(h['codigo_inicial']):
            if len(c) >= len(tar['code']): erro(i, 'dificil.codigo_inicial[%d] não é menor que o código do Normal' % k)
    # restrições do Difícil que a solução de referência precisa cumprir
    if len(f['solucao_comentada']) == 3 and isinstance(r.get(lang), dict):
        ref = f['solucao_comentada'][2]
        ml = r[lang].get('max_linhas_codigo')
        if ml is not None:
            n = len([l for l in sem_comentarios(ref, lang).splitlines() if l.strip()])
            if n > ml: erro(i, 'a solução de referência tem %d linhas, mais que max_linhas_codigo=%d' % (n, ml))
        for fn in r[lang].get('funcoes_proibidas', []):
            if re.search(r'\b%s\s*\(' % re.escape(fn), sem_comentarios(ref, lang)): erro(i, 'a solução usa a função proibida %s' % fn)
    # passos não entregam a solução
    if len(f['solucao_comentada']) == 3:
        for e in (1, 2, 3):
            sig = linhas_significativas(f['solucao_comentada'][e - 1], lang)
            if not sig: continue
            textos = [norm(p.get('explicacao', '') + '\n' + p.get('exemplo_minimo', '')) for p in por_etapa[e]]
            solucao_toda = norm(sem_comentarios(f['solucao_comentada'][e - 1], lang))
            for p, t in zip(por_etapa[e], textos):
                if solucao_toda and solucao_toda in t: erro(i, 'passo "%s" contém a solução inteira' % p['titulo'])
                achadas = sum(1 for l in sig if l in t)
                if achadas / len(sig) > 0.5 and achadas >= 3:
                    erro(i, 'passo "%s" repete %d de %d linhas da solução da etapa %d' % (p['titulo'], achadas, len(sig), e))
            todo = ' '.join(textos)
            achadas = sum(1 for l in sig if l in todo)
            if len(sig) >= 4 and achadas / len(sig) > 0.75:
                erro(i, 'os passos da etapa %d juntos repetem %d de %d linhas da solução' % (e, achadas, len(sig)))
    # anacronismos
    codigos = list(f['codigo_inicial']) + list(f['solucao_comentada']) + list(h['codigo_inicial']) + [p.get('exemplo_minimo', '') for p in f['passos']]
    anacr = {'js': [r'\basync\b', r'\bawait\b'], 'php': [r'\bPDO\b', r'password_hash', r'password_verify', r'\$_(GET|POST|SESSION|SERVER)\b', r'mysqli_'],
             'c': [r'(?m)(^|\s)//(?!/)']}
    for rx in anacr.get(lang, []):
        for c in codigos:
            if re.search(rx, sem_comentarios(c, lang) if rx != anacr['c'][0] else c): erro(i, 'anacronismo (%s) em código' % rx); break
    texto_total = json.dumps(d, ensure_ascii=False)
    if lang == 'js' and re.search(r'\b(async|await)\b', texto_total): erro(i, 'async/await aparece no conteúdo (não existe em ES2015)')


def checar_guia(lang):
    caminho = os.path.join(AQUI, 'guias', lang + '.json')
    if not os.path.exists(caminho): return erro('guia ' + lang, 'arquivo não existe')
    g = carregar(caminho)
    n = 'guia ' + lang
    for k in ('linguagem', 'titulo', 'secoes', 'armadilhas', 'glossario'):
        if k not in g: erro(n, 'falta %s' % k)
    if g.get('linguagem') != lang: erro(n, 'linguagem errada')
    if len(g.get('secoes', [])) < 4: erro(n, 'poucas seções')
    for s in g.get('secoes', []):
        if not s.get('titulo') or not s.get('itens'): erro(n, 'seção mal formada')
        for it in s.get('itens', []):
            if not it.get('codigo') or not it.get('explicacao'): erro(n, 'item sem codigo/explicacao em %s' % s.get('titulo'))
    if len(g.get('armadilhas', [])) < 5: erro(n, 'poucas armadilhas')
    if len(g.get('glossario', [])) < 8: erro(n, 'glossário com menos de 8 termos')
    t = json.dumps(g, ensure_ascii=False)
    if lang == 'js' and re.search(r'(?<![\w-])await\s', t.replace('não existe', '')) and 'ES2015' not in t: erro(n, 'menciona await sem contexto')
    if lang == 'php' and not re.search(r'mysql_query', t): erro(n, 'o guia de PHP precisa explicar mysql_query (PHP de 2000)')
    if lang == 'php' and not re.search(r'HTTP_POST_VARS', t): erro(n, 'o guia de PHP precisa explicar $HTTP_POST_VARS')


# ---------------------------------------------------------------- execução
def acha(prog): return shutil.which(prog)


def rodar_c(i, k, codigo, tmp):
    cc = acha('cc') or acha('gcc')
    if not cc: return None, 'sem compilador C'
    sol = os.path.join(tmp, 'sol.c'); exe = os.path.join(tmp, 'teste')
    open(sol, 'w', encoding='utf-8').write(codigo)
    driver = os.path.join(AQUI, 'verificacao', i + '.c')
    cmd = [cc, '-std=c89', '-pedantic', '-Wno-long-long', '-Wall', '-Werror', '-DATE=%d' % k, '-DSOLUCAO="%s"' % sol,
           '-I' + os.path.join(AQUI, 'verificacao'), driver, '-o', exe]
    p = subprocess.run(cmd, capture_output=True, text=True)
    if p.returncode != 0: return False, 'não compilou:\n' + p.stderr[:800]
    p = subprocess.run([exe], capture_output=True, text=True, timeout=30)
    return p.returncode == 0, p.stdout


def rodar_js(i, k, codigo, tmp):
    node = acha('node')
    if not node: return None, 'sem node'
    sol = os.path.join(tmp, 'sol.js'); open(sol, 'w', encoding='utf-8').write(codigo)
    p = subprocess.run([node, os.path.join(AQUI, 'verificacao', i + '.cjs'), sol, str(k)], capture_output=True, text=True, timeout=60)
    return p.returncode == 0, p.stdout + p.stderr


def rodar_php(i, k, codigo, tmp):
    php = acha('php')
    if not php: return None, 'sem php'
    extras = {}
    partes = codigo.split('// sair.php')
    sol = os.path.join(tmp, 'sol.php'); open(sol, 'w', encoding='utf-8').write(partes[0])
    if len(partes) > 1: open(os.path.join(tmp, 'sair.php'), 'w', encoding='utf-8').write(partes[1].lstrip())
    p = subprocess.run([sys.executable, os.path.join(AQUI, 'verificacao', i + '.py'), sol, str(k)], capture_output=True, text=True, timeout=300,
                       cwd=os.path.join(AQUI, 'verificacao'))
    return p.returncode == 0, p.stdout + p.stderr


def executar(i, d):
    lang = i.split('-')[0]
    ok_geral = True
    for k in (1, 2, 3):
        tmp = tempfile.mkdtemp(prefix='hello-val-')
        try:
            cod = d['facil']['solucao_comentada'][k - 1]
            ok, saida = {'c': rodar_c, 'js': rodar_js, 'php': rodar_php}[lang](i, k, cod, tmp)
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
        if ok is None: aviso(i, 'etapa %d: execução pulada (%s)' % (k, saida)); continue
        if not ok:
            ok_geral = False
            erro(i, 'a solução da etapa %d NÃO passa nos testes:\n%s' % (k, '\n'.join(l for l in saida.splitlines() if not l.startswith('OK'))[:1200]))
    return ok_geral


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    rapido = '--rapido' in sys.argv
    ids = args or IDS
    tarefas = {}
    for f in carregar(os.path.join(RAIZ, 'docs', 'tarefas.v2.json')):
        for t in f['tarefas']: tarefas[t['id']] = t
    for i in ids:
        caminho = os.path.join(AQUI, i + '.json')
        if not os.path.exists(caminho): erro(i, 'arquivo %s.json não existe' % i); continue
        try:
            d = carregar(caminho)
        except ValueError as e:
            erro(i, 'JSON inválido: %s' % e); continue
        antes = len(erros)
        checar_tarefa(i, d, tarefas.get(i))
        if not rapido and len(erros) == antes: executar(i, d)
        print(('ok    ' if len(erros) == antes else 'ERRO  ') + i, flush=True)
    if not args:
        for lang in ('c', 'php', 'js'): checar_guia(lang)
        if not os.path.exists(os.path.join(AQUI, 'pendencias_v2.md')): erro('pendencias', 'falta docs/dificuldade/pendencias_v2.md')
    for a in avisos: print('aviso:', a)
    for e in erros: print('ERRO:', e)
    print('\n%d tarefa(s) conferida(s), %d erro(s), %d aviso(s)' % (len(ids), len(erros), len(avisos)))
    sys.exit(1 if erros else 0)


if __name__ == '__main__':
    main()
