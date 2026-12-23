#!/usr/bin/env python3
"""Valida o conteúdo dos modos Fácil e Difícil (docs/dificuldade/).

Uso:  python3 docs/dificuldade/validar.py [--sem-executar] [id ...]

Confere sempre (sem PHP nem banco):
  - o esquema de cada <id>.json e de guias/<linguagem>.json (README.md);
  - 3 códigos iniciais por modo e referências de etapa válidas (1 a 3);
  - a lacuna `____` nos esqueletos do Fácil, e nenhuma nos do Difícil;
  - que nenhum passo guiado traz a solução inteira da etapa.

Executa, quando o ambiente existe (php; para SQL, também o PostgreSQL descartável):
  - asm e sql: cada solução comentada contra os testes escondidos, e a
    solução da etapa 3 sob as restrições do Difícil (instruções, tempo, linhas,
    comandos, tamanho);
  - md: cada solução comentada contra os testes de agentes (gravações locais).

Banco para o SQL (mesmas variáveis do projeto): DB_DESCARTAVEL_HOST, _PORT,
_DATABASE, _USERNAME e _PASSWORD no ambiente, ou DESC_ENV=<caminho de um .env>.
Sem senha, o SQL é pulado com um aviso. Os testes escondidos ficam só no servidor:
este script nunca imprime enunciado de teste, só ids e mensagens do corretor.
"""
import json, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
DIR = RAIZ / 'docs' / 'dificuldade'
IDS = [f'{f}-{n}' for f in ('asm', 'sql', 'md') for n in range(1, 6)]
LING = ('asm', 'sql', 'md')
erros, avisos = [], []

def erro(t, m): erros.append(f'{t}: {m}')
def aviso(m): avisos.append(m)

# ----------------------------------------------------------------- esquema
def texto(x): return isinstance(x, str) and x.strip() != ''
def lista_textos(x): return isinstance(x, list) and len(x) > 0 and all(texto(i) for i in x)

def valida_tarefa(i, d):
    if d.get('id') != i: erro(i, 'campo "id" diferente do nome do arquivo')
    f, h = d.get('facil'), d.get('dificil')
    if not isinstance(f, dict) or not isinstance(h, dict): return erro(i, 'faltam "facil" ou "dificil"')
    if not texto(f.get('visao_geral')): erro(i, 'facil.visao_geral vazio')
    if not lista_textos(f.get('pre_requisitos')): erro(i, 'facil.pre_requisitos precisa de itens')
    for ch in ('codigo_inicial', 'solucao_comentada'):
        v = f.get(ch)
        if not (isinstance(v, list) and len(v) == 3 and all(texto(c) for c in v)): erro(i, f'facil.{ch} precisa de 3 códigos')
    ci = h.get('codigo_inicial')
    if not (isinstance(ci, list) and len(ci) == 3 and all(isinstance(c, str) for c in ci)): erro(i, 'dificil.codigo_inicial precisa de 3 textos (podem ser vazios)')
    for c in (f.get('codigo_inicial') or []):
        if isinstance(c, str) and '____' not in c: erro(i, 'esqueleto do Fácil sem lacuna "____"')
    for c in (ci or []):
        if isinstance(c, str) and '____' in c: erro(i, 'código do Difícil não deve ter "____"')
    ps = f.get('passos')
    if not (isinstance(ps, list) and ps): erro(i, 'facil.passos vazio')
    else:
        etapas = set()
        for p in ps:
            if not (isinstance(p, dict) and all(texto(p.get(k)) for k in ('titulo', 'explicacao', 'exemplo_minimo')) and p.get('etapa') in (1, 2, 3)):
                erro(i, f'passo mal formado: {str(p)[:60]}')
            else: etapas.add(p['etapa'])
        if etapas != {1, 2, 3}: erro(i, f'passos cobrem só as etapas {sorted(etapas)}')
    ec = f.get('erros_comuns')
    if not (isinstance(ec, list) and len(ec) >= 3 and all(isinstance(e, dict) and all(texto(e.get(k)) for k in ('padrao', 'sintoma', 'causa', 'como_corrigir')) for e in ec)):
        erro(i, 'facil.erros_comuns: pelo menos 3, com padrao/sintoma/causa/como_corrigir')
    gl = f.get('glossario')
    if not (isinstance(gl, list) and gl and all(isinstance(g, dict) and texto(g.get('termo')) and texto(g.get('definicao')) for g in gl)): erro(i, 'facil.glossario mal formado')
    if not texto(h.get('desafio_extra')): erro(i, 'dificil.desafio_extra vazio')
    r = h.get('restricoes')
    if not isinstance(r, dict): return erro(i, 'dificil.restricoes ausente')
    if not (isinstance(r.get('max_tentativas_por_etapa'), int) and r['max_tentativas_por_etapa'] > 0): erro(i, 'max_tentativas_por_etapa deve ser inteiro > 0')
    for fase, chaves in (('asm', ('max_instrucoes_executadas',)), ('sql', ('tempo_ms', 'linhas_maximas')), ('md', ('passos', 'cota_pedidos'))):
        b = r.get(fase)
        if not isinstance(b, dict) or any(not (isinstance(b.get(k), int) and b[k] >= 0) for k in chaves): erro(i, f'restricoes.{fase} sem as chaves {chaves}')
    if not (isinstance(h.get('pontos_extra'), int) and h['pontos_extra'] >= 0): erro(i, 'pontos_extra inteiro >= 0')
    fase = i.split('-')[0]
    if isinstance(r.get(fase), dict) and fase == 'asm' and r['asm'].get('max_instrucoes_executadas', 0) <= 0: erro(i, 'asm precisa de max_instrucoes_executadas > 0 (medido)')
    if isinstance(r.get(fase), dict) and fase == 'sql' and r['sql'].get('tempo_ms', 0) <= 0: erro(i, 'sql precisa de tempo_ms > 0 (medido)')

def valida_guia(l, d):
    t = f'guia {l}'
    if d.get('linguagem') != l or not texto(d.get('titulo')): erro(t, 'linguagem/titulo')
    ss = d.get('secoes')
    if not (isinstance(ss, list) and len(ss) >= 3): return erro(t, 'precisa de pelo menos 3 seções')
    for s in ss:
        if not (texto(s.get('titulo')) and isinstance(s.get('itens'), list) and s['itens'] and all(texto(i.get('codigo')) and texto(i.get('explicacao')) for i in s['itens'])):
            erro(t, f'seção mal formada: {s.get("titulo")}')
    if not lista_textos(d.get('armadilhas')) or len(d['armadilhas']) < 5: erro(t, 'armadilhas: pelo menos 5')
    extras = set(d) - {'linguagem', 'titulo', 'secoes', 'armadilhas'}
    if extras: erro(t, f'chaves fora do contrato: {sorted(extras)}')

# ------------------------------------------- passos não revelam a solução
def limpa(c):
    # tira comentários (; -- <!-- -->) e deixa só o código
    s = re.sub(r'<!--.*?-->', '', c, flags=re.S)
    out = []
    for ln in s.splitlines():
        ln = re.sub(r'\s(;|--|//).*$', '', ln) if not ln.lstrip().startswith(('--', ';', '//')) else ''
        if ln.strip(): out.append(ln)
    return out

def norm(s): return re.sub(r'\s+', ' ', s.strip().lower())

def linhas_significativas(sol):
    return [norm(l) for l in limpa(sol) if len(norm(l)) >= 12]

def valida_passos(i, d):
    f = d.get('facil', {})
    sols, ps = f.get('solucao_comentada'), f.get('passos')
    if not (isinstance(sols, list) and len(sols) == 3 and isinstance(ps, list)): return
    for n in (1, 2, 3):
        linhas = linhas_significativas(sols[n - 1])
        if len(linhas) < 3: continue
        todos = ''
        for p in [p for p in ps if isinstance(p, dict) and p.get('etapa') == n]:
            t = norm(p.get('explicacao', '') + '\n' + p.get('exemplo_minimo', ''))
            todos += '\n' + t
            achou = sum(1 for l in linhas if l in t)
            if achou / len(linhas) >= 0.7:
                erro(i, f'passo "{p.get("titulo")}" (etapa {n}) traz {achou}/{len(linhas)} linhas da solução')
        achou = sum(1 for l in linhas if l in todos)
        if achou == len(linhas): erro(i, f'os passos da etapa {n} juntos trazem a solução inteira')

# ---------------------------------------------------------------- PHP
PHP_ASM = r'''<?php
[$_, $raiz, $id, $arq] = $argv;
spl_autoload_register(function ($c) use ($raiz) { if (str_starts_with($c, 'App\\')) { $f = $raiz.'/app/'.str_replace('\\','/',substr($c,4)).'.php'; if (is_file($f)) require $f; } });
use App\Montador\{Parser,Montador,Bancada,CatalogoDeTestes,TesteFalhou,ErroDoMontador};
$tar=null; foreach (json_decode(file_get_contents(getenv('TAREFAS')),true) as $f) foreach ($f['tarefas'] as $t) if ($t['id']===$id) $tar=$t;
try { $p = Parser::analisar(file_get_contents($arq)); Montador::montar($p); }
catch (ErroDoMontador $e) { echo json_encode(['montou'=>false,'erro'=>$e->textoParaJogador()], JSON_UNESCAPED_UNICODE); exit; }
$b = new Bancada($p); $res=[];
foreach ($tar['etapas'] as $et) foreach ($et['testes'] as $t) { $caso = CatalogoDeTestes::caso($t['id']); $r=['id'=>$t['id'],'etapa'=>$et['n'],'passou'=>true,'msg'=>null];
  try { $caso($b); } catch (TesteFalhou $x) { $r['passou']=false; $r['msg']=$x->getMessage(); } catch (Throwable $x) { $r['passou']=false; $r['msg']=get_class($x).': '.$x->getMessage(); }
  $res[]=$r; }
echo json_encode(['montou'=>true,'res'=>$res], JSON_UNESCAPED_UNICODE);
'''
PHP_SHIM = r'''<?php
namespace Symfony\Component\Process { if (!class_exists(PhpExecutableFinder::class)) { class PhpExecutableFinder { function find($a=true){ return PHP_BINARY; } } } }
'''
PHP_SQL = r'''<?php
[$_, $raiz, $id, $arq] = $argv;
require __DIR__.'/shim.php';
function report($e){ fwrite(STDERR, "report: ".get_class($e).': '.$e->getMessage()."\n"); }
function config($k, $d=null){
  if ($k==='database.connections.descartavel') return ['host'=>getenv('DB_H'),'port'=>getenv('DB_P'),'database'=>getenv('DB_N'),'username'=>getenv('DB_U'),'password'=>getenv('DB_S'),'sslmode'=>'prefer'];
  if ($k==='hello.sql') return ['tempo_ms'=>(int)getenv('L_TEMPO'),'tempo_total_ms'=>60000,'lock_ms'=>2000,'ocioso_ms'=>10000,'tamanho_maximo'=>(int)getenv('L_TAM'),'comandos_maximos'=>(int)getenv('L_CMD'),'linhas_maximas'=>(int)getenv('L_LIN'),'conexoes'=>5,'tamanho_maximo_esquema'=>268435456,'idade_limpeza_s'=>600];
  return $d; }
class Col { function __construct(public array $a){} function first($f){ foreach($this->a as $x) if($f($x)) return $x; return null; } }
function collect($a){ return new Col($a); }
function base_path($p=''){ global $raiz; return $raiz.'/'.$p; }
spl_autoload_register(function ($c) use ($raiz) { if (str_starts_with($c,'App\\')) { $f=$raiz.'/app/'.str_replace('\\','/',substr($c,4)).'.php'; if (is_file($f)) require $f; }});
use App\BancoDescartavel\{Esquema,Servidor,Limites,Ambiente};
$tar=null; foreach (json_decode(file_get_contents($raiz.'/docs/tarefas.v2.json'),true) as $f) foreach ($f['tarefas'] as $t) if ($t['id']===$id) $tar=$t;
$testes=[]; foreach ($tar['etapas'] as $e) foreach ($e['testes'] as $t) $testes[]=['id'=>$t['id'],'nome'=>$t['nome'],'etapa'=>$e['n']];
$cls='App\\BancoDescartavel\\Testes\\TestesSql'.substr($id,4); $suite=new $cls;
$esq=Esquema::criar(Servidor::daConfig(),Limites::daConfig());
try { $esq->vigiar(); $res=$suite->corrigir(new Ambiente($esq), file_get_contents($arq), array_map(fn($t)=>['id'=>$t['id'],'nome'=>$t['nome']],$testes)); }
finally { $esq->apagar(); }
$out=[]; foreach ($res as $k=>$r) $out[]=['id'=>$testes[$k]['id'],'etapa'=>$testes[$k]['etapa'],'passou'=>$r->passou,'msg'=>$r->mensagem];
echo json_encode(['res'=>$out], JSON_UNESCAPED_UNICODE);
'''
PHP_MD = r'''<?php
[$_, $raiz, $id, $arq] = $argv;
function report($e){ fwrite(STDERR, "report: ".get_class($e).': '.$e->getMessage()."\n"); }
function config($k,$d=null){ if($k==='hello.agentes.gravacoes') return $GLOBALS['raiz'].'/app/Agentes/Gravacoes'; if($k==='ai.providers') return []; if($k==='app.key') return null; return $d; }
spl_autoload_register(function ($c) use ($raiz) { if (str_starts_with($c,'App\\')) { $f=$raiz.'/app/'.str_replace('\\','/',substr($c,4)).'.php'; if (is_file($f)) require $f; }});
use App\Agentes\Avaliacao\Testes\CatalogoDeTestesDeAgentes; use App\Agentes\Avaliacao\Analise\{RegrasDoAtaque,RegrasDaSuite}; use App\Agentes\Avaliacao\Simulacao\AgenteSimulado; use App\Agentes\Gravacao\RepositorioDeGravacoes; use App\Agentes\Avaliacao\Documento;
$ag=new AgenteSimulado(new RepositorioDeGravacoes); $cat=new CatalogoDeTestesDeAgentes(new RegrasDoAtaque($ag), new RegrasDaSuite($ag));
$tar=null; foreach (json_decode(file_get_contents($raiz.'/docs/tarefas.v2.json'),true) as $f) foreach ($f['tarefas'] as $t) if ($t['id']===$id) $tar=$t;
$doc=Documento::deTexto(file_get_contents($arq)); $out=[];
foreach ($tar['etapas'] as $e) foreach ($e['testes'] as $t) { $c=$cat->caso($t['id']); try { $m=$c($doc); } catch (Throwable $x) { $m='EXC '.$x->getMessage(); } $out[]=['id'=>$t['id'],'etapa'=>$e['n'],'passou'=>$m===null,'msg'=>$m]; }
echo json_encode(['res'=>$out],JSON_UNESCAPED_UNICODE);
'''

def php_ok():
    try: return subprocess.run(['php', '-v'], capture_output=True).returncode == 0
    except FileNotFoundError: return False

def roda(args, env=None, tempo=300):
    e = dict(os.environ); e.update(env or {})
    r = subprocess.run(args, capture_output=True, text=True, env=e, timeout=tempo)
    try: return json.loads(r.stdout)
    except Exception: return {'falha': (r.stdout + r.stderr)[:400]}

def confere(i, nome, saida, ate_etapa):
    if 'falha' in saida: return erro(i, f'{nome}: o executor falhou: {saida["falha"]}')
    if saida.get('montou') is False: return erro(i, f'{nome}: não montou: {saida.get("erro")}')
    ruins = [r for r in saida['res'] if r['etapa'] <= ate_etapa and not r['passou']]
    for r in ruins: erro(i, f'{nome}: teste {r["id"]} falhou: {r["msg"]}')

def le_env(caminho):
    out = {}
    try:
        for ln in Path(caminho).read_text().splitlines():
            if '=' in ln and not ln.lstrip().startswith('#'):
                k, v = ln.split('=', 1); out[k.strip()] = v.strip().strip('"\'')
    except OSError: pass
    return out

def executa(tarefas, tmp):
    (tmp / 'runasm.php').write_text(PHP_ASM); (tmp / 'runsql.php').write_text(PHP_SQL)
    (tmp / 'shim.php').write_text(PHP_SHIM); (tmp / 'runmd.php').write_text(PHP_MD)
    envf = le_env(os.environ.get('DESC_ENV', '')) if os.environ.get('DESC_ENV') else {}
    pega = lambda k, d='': os.environ.get(k) or envf.get(k) or d
    senha = pega('DB_DESCARTAVEL_PASSWORD')
    n = 0
    for i, d in tarefas.items():
        fase = i.split('-')[0]; r = d['dificil']['restricoes']
        for etapa in (1, 2, 3):
            arq = tmp / f'{i}-e{etapa}.txt'; arq.write_text(d['facil']['solucao_comentada'][etapa - 1])
            if fase == 'asm':
                s = roda(['php', str(tmp / 'runasm.php'), str(RAIZ), i, str(arq)], {'TAREFAS': str(RAIZ / 'docs/tarefas.v2.json')})
            elif fase == 'sql':
                if not senha: continue
                s = roda(['php', str(tmp / 'runsql.php'), str(RAIZ), i, str(arq)], amb_sql(pega, senha, None))
            else:
                s = roda(['php', str(tmp / 'runmd.php'), str(RAIZ), i, str(arq)])
            confere(i, f'solução da etapa {etapa}', s, etapa); n += 1
        # restrições do Difícil: a solução da etapa 3 tem de passar todas as etapas dentro delas
        arq = tmp / f'{i}-e3.txt'
        if fase == 'asm':
            lim = r['asm']['max_instrucoes_executadas']
            raiz2 = tmp / f'raiz-{i}'; shutil.rmtree(raiz2, ignore_errors=True); (raiz2 / 'app').mkdir(parents=True)
            shutil.copytree(RAIZ / 'app' / 'Montador', raiz2 / 'app' / 'Montador')
            mq = raiz2 / 'app' / 'Montador' / 'Maquina.php'
            novo = re.sub(r'(LIMITE_PADRAO\s*=\s*)[\d_]+', rf'\g<1>{lim}', mq.read_text()); mq.write_text(novo)
            s = roda(['php', str(tmp / 'runasm.php'), str(raiz2), i, str(arq)], {'TAREFAS': str(RAIZ / 'docs/tarefas.v2.json')})
            confere(i, f'Difícil (limite de {lim} instruções)', s, 3)
            # controle negativo: com limite 15% menor, algo precisa falhar (o limite não é folgado demais)
            raiz3 = tmp / f'raiz-{i}-neg'; shutil.rmtree(raiz3, ignore_errors=True); shutil.copytree(raiz2, raiz3)
            mq3 = raiz3 / 'app' / 'Montador' / 'Maquina.php'
            mq3.write_text(re.sub(r'(LIMITE_PADRAO\s*=\s*)[\d_]+', rf'\g<1>{int(lim * 0.5)}', mq3.read_text()))
            s = roda(['php', str(tmp / 'runasm.php'), str(raiz3), i, str(arq)], {'TAREFAS': str(RAIZ / 'docs/tarefas.v2.json')})
            if 'res' in s and all(x['passou'] for x in s['res']): erro(i, f'o limite de {lim} instruções é folgado demais (com metade ainda passa tudo)')
        elif fase == 'sql' and senha:
            # o limite de tamanho vale para o SQL do jogador; a solução comentada tem comentários,
            # então o Difícil é conferido com a solução de referência (sem comentários)
            ref = referencia_sql(i)
            if ref: arq.write_text(ref)
            s = roda(['php', str(tmp / 'runsql.php'), str(RAIZ), i, str(arq)], amb_sql(pega, senha, r['sql']))
            confere(i, 'Difícil (limites de tempo, linhas, comandos e tamanho)', s, 3)
            tam = r['sql'].get('tamanho_maximo', 0)
            if tam and ref and len(ref) > tam: erro(i, f'tamanho_maximo {tam} é menor que a solução de referência ({len(ref)})')
        n += 1
    return n

def amb_sql(pega, senha, r):
    r = r or {}
    return {'DB_H': pega('DB_DESCARTAVEL_HOST', '127.0.0.1'), 'DB_P': pega('DB_DESCARTAVEL_PORT', '5432'),
            'DB_N': pega('DB_DESCARTAVEL_DATABASE', 'hello_descartavel'), 'DB_U': pega('DB_DESCARTAVEL_USERNAME', 'hello_descartavel'),
            'DB_S': senha, 'L_TEMPO': str(r.get('tempo_ms') or 5000), 'L_TAM': str(r.get('tamanho_maximo') or 20000),
            'L_CMD': str(r.get('comandos_maximos') or 100), 'L_LIN': str(r.get('linhas_maximas') or 200)}

def referencia_sql(i):
    try:
        for f in json.loads((RAIZ / 'docs/tarefas.v2.json').read_text()):
            for t in f['tarefas']:
                if t['id'] == i: return t.get('solucao')
    except Exception: pass
    return None

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    sem = '--sem-executar' in sys.argv
    alvo = args or IDS
    tarefas = {}
    for i in alvo:
        p = DIR / f'{i}.json'
        if not p.exists(): erro(i, 'arquivo ausente'); continue
        try: d = json.loads(p.read_text())
        except Exception as e: erro(i, f'JSON inválido: {e}'); continue
        valida_tarefa(i, d); valida_passos(i, d)
        if not any(e.startswith(i + ':') for e in erros): tarefas[i] = d
    if not args:
        for l in LING:
            p = DIR / 'guias' / f'{l}.json'
            if not p.exists(): erro(f'guia {l}', 'arquivo ausente'); continue
            try: valida_guia(l, json.loads(p.read_text()))
            except Exception as e: erro(f'guia {l}', f'JSON inválido: {e}')
    n = 0
    if sem: aviso('execução das soluções pulada (--sem-executar)')
    elif not php_ok(): aviso('php não encontrado: soluções não executadas')
    elif tarefas:
        if any(i.startswith('sql') for i in tarefas) and not (os.environ.get('DB_DESCARTAVEL_PASSWORD') or (os.environ.get('DESC_ENV') and le_env(os.environ['DESC_ENV']).get('DB_DESCARTAVEL_PASSWORD'))):
            aviso('sem DB_DESCARTAVEL_PASSWORD (ou DESC_ENV): o SQL foi validado só no esquema')
        with tempfile.TemporaryDirectory() as t:
            n = executa(tarefas, Path(t))
    for a in avisos: print('AVISO:', a)
    if erros:
        print(f'\n{len(erros)} problema(s):'); [print(' -', e) for e in erros]; sys.exit(1)
    print(f'OK: {len(alvo)} tarefa(s) e {0 if args else len(LING)} guia(s) válidos; {n} execuções de solução passaram.')

if __name__ == '__main__': main()
