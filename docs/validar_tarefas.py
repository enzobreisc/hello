#!/usr/bin/env python3
"""Valida docs/tarefas.v2.json e docs/testes/*.md.

Uso:  python3 docs/validar_tarefas.py
Sai com código 0 se tudo estiver certo, ou 1 com a lista de problemas.
Só usa a biblioteca padrão do Python 3.
"""
import json
import os
import re
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
V2 = os.path.join(AQUI, 'tarefas.v2.json')
V1 = os.path.join(AQUI, 'tarefas.json')
TESTES = os.path.join(AQUI, 'testes')

PREFIXOS = ['asm', 'c', 'php', 'sql', 'js', 'md']
TIPOS = ['funcionar', 'borda', 'endurecer']
NIVEIS = ['sutil', 'media', 'quase']
# ids que existiam em docs/tarefas.json (usados se o arquivo antigo não estiver ao lado)
IDS_ORIGINAIS = ['%s-%d' % (p, n) for p in PREFIXOS for n in range(1, 5)]
# restos do MySQL que não podem sobrar na fase de SQL (PostgreSQL)
PROIBIDOS_SQL = ['AUTO_INCREMENT', 'DATETIME', 'ENGINE', 'filesort', 'type ALL', 'InnoDB', 'START TRANSACTION;', 'Using where']

erros = []


def erro(msg):
    erros.append(msg)


def carregar(caminho):
    try:
        with open(caminho, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError) as e:
        erro('não consegui ler %s: %s' % (caminho, e))
        return None


def texto_sql(t):
    partes = [t.get('code', ''), t.get('solucao', ''), json.dumps(t.get('fim', {}), ensure_ascii=False),
              json.dumps(t.get('res', {}), ensure_ascii=False), t.get('dt', ''), t.get('db', ''), t.get('de', '')]
    return '\n'.join(partes)


def ler_md(tid):
    caminho = os.path.join(TESTES, tid + '.md')
    if not os.path.isfile(caminho):
        erro('%s: falta docs/testes/%s.md' % (tid, tid))
        return None
    with open(caminho, encoding='utf-8') as f:
        return f.read()


def validar_tarefa(t, fase, ids_vistos, ids_testes):
    tid = t.get('id', '?')
    ctx = tid
    if tid in ids_vistos:
        erro('%s: id repetido' % tid)
    ids_vistos.add(tid)

    for campo in ('nome', 'desc', 'historia', 'enunciado', 'code', 'hl', 'dt', 'db', 'de', 'pistas', 'etapas', 'fim', 'solucao', 'testes_arquivo'):
        if campo not in t or t[campo] in (None, ''):
            if campo == 'hl' and t.get(campo) == 0:
                continue
            erro('%s: campo ausente ou vazio: %s' % (ctx, campo))

    # código inicial: tem de ter algo a fazer
    if t.get('code') and t.get('solucao'):
        if t['code'].strip() == t['solucao'].strip():
            erro('%s: o code inicial é igual à solução' % ctx)
        if t['solucao'].strip() in t['code']:
            erro('%s: o code inicial já contém a solução inteira' % ctx)
    if isinstance(t.get('code'), str) and isinstance(t.get('hl'), int):
        n = len(t['code'].split('\n'))
        if not (0 <= t['hl'] < n):
            erro('%s: hl=%s fora do code (%d linhas)' % (ctx, t['hl'], n))

    fim = t.get('fim')
    if isinstance(fim, dict):
        if isinstance(fim.get('code'), str) and isinstance(fim.get('hl'), int) and fim['hl'] != -1:
            if not (0 <= fim['hl'] < len(fim['code'].split('\n'))):
                erro('%s: fim.hl=%s fora de fim.code' % (ctx, fim['hl']))
        if not isinstance(fim.get('etapas'), list) or len(fim['etapas']) != 3:
            erro('%s: fim.etapas precisa ter 3 itens' % ctx)
    else:
        erro('%s: fim ausente' % ctx)

    # pistas em 3 níveis
    p = t.get('pistas')
    if not isinstance(p, dict) or any(not isinstance(p.get(n), str) or len(p.get(n, '').strip()) < 20 for n in NIVEIS):
        erro('%s: pistas precisa de %s, com texto' % (ctx, ', '.join(NIVEIS)))

    # etapas e testes
    etapas = t.get('etapas')
    nomes_json = []
    if not isinstance(etapas, list) or len(etapas) != 3:
        erro('%s: precisa de exatamente 3 etapas (tem %s)' % (ctx, len(etapas) if isinstance(etapas, list) else etapas))
        etapas = etapas if isinstance(etapas, list) else []
    total = 0
    for i, e in enumerate(etapas, 1):
        if e.get('n') != i:
            erro('%s: etapa %d com n=%s' % (ctx, i, e.get('n')))
        if i <= len(TIPOS) and e.get('tipo') != TIPOS[i - 1]:
            erro('%s: etapa %d deveria ser do tipo %s e é %s' % (ctx, i, TIPOS[i - 1], e.get('tipo')))
        for campo in ('titulo', 'objetivo'):
            if not e.get(campo):
                erro('%s: etapa %d sem %s' % (ctx, i, campo))
        ts = e.get('testes', [])
        if not ts:
            erro('%s: etapa %d sem testes' % (ctx, i))
        for m, te in enumerate(ts, 1):
            esperado = '%s-e%d-t%d' % (tid, i, m)
            if te.get('id') != esperado:
                erro('%s: id de teste %r, esperado %r' % (ctx, te.get('id'), esperado))
            if not te.get('nome'):
                erro('%s: teste %s sem nome' % (ctx, esperado))
            if te.get('id') in ids_testes:
                erro('%s: id de teste repetido: %s' % (ctx, te.get('id')))
            ids_testes.add(te.get('id'))
            nomes_json.append((te.get('id'), te.get('nome')))
        total += len(ts)
        if fase['arquivo'] == 'hello.asm' and not e.get('terminal'):
            erro('%s: etapa %d de Assembly sem saída de terminal esperada (terminal)' % (ctx, i))
    if not (6 <= total <= 10):
        erro('%s: %d testes (o mínimo é 6 e o máximo é 10)' % (ctx, total))

    # arquivo de testes: existe e tem exatamente os mesmos nomes
    if t.get('testes_arquivo') != 'docs/testes/%s.md' % tid:
        erro('%s: testes_arquivo deveria ser docs/testes/%s.md' % (ctx, tid))
    md = ler_md(tid)
    if md is not None:
        achados = re.findall(r'^### (\S+) · (.+)$', md, flags=re.M)
        if achados != nomes_json:
            faltam = [x for x in nomes_json if x not in achados]
            sobram = [x for x in achados if x not in nomes_json]
            erro('%s: docs/testes/%s.md não bate com o JSON (faltam %s; sobram %s)' % (ctx, tid, faltam[:2], sobram[:2]))
        for campo in ('Entrada', 'Saída esperada', 'O que prova'):
            qtd = len(re.findall(r'^- \*\*%s:\*\* \S' % re.escape(campo), md, flags=re.M))
            if qtd != len(nomes_json):
                erro('%s: %d testes, mas %d linhas "%s" no md' % (ctx, len(nomes_json), qtd, campo))
        if 'Solução de referência' not in md:
            erro('%s: md sem solução de referência' % ctx)

    return total


def main():
    d = carregar(V2)
    if d is None:
        return fim()
    if not isinstance(d, list) or len(d) != 6:
        erro('esperava uma lista de 6 fases e achei %s' % (len(d) if isinstance(d, list) else type(d).__name__))
        return fim()

    ids_vistos, ids_testes = set(), set()
    totais = {}
    for fase in d:
        arq = fase.get('arquivo', '')
        pref = arq.replace('hello.', '')
        if pref not in PREFIXOS:
            erro('fase %s: arquivo inesperado %r' % (fase.get('fase'), arq))
            continue
        tarefas = fase.get('tarefas', [])
        ids = [t.get('id') for t in tarefas]
        esperados = ['%s-%d' % (pref, n) for n in range(1, 6)]
        if ids != esperados:
            erro('fase %s: ids %s, esperado %s' % (fase.get('fase'), ids, esperados))
        if fase.get('desafio') != '%s-5' % pref:
            erro('fase %s: campo desafio deveria ser %s-5' % (fase.get('fase'), pref))
        for t in tarefas:
            totais[t.get('id')] = validar_tarefa(t, fase, ids_vistos, ids_testes)
            if t.get('id') == '%s-5' % pref:
                if not t.get('chefe'):
                    erro('%s: o desafio de fase precisa de chefe=true' % t.get('id'))
                enun = [len(x.get('enunciado', '')) for x in tarefas[:4]]
                if len(t.get('enunciado', '')) <= max(enun):
                    erro('%s: o enunciado do chefe precisa ser maior que o das outras tarefas' % t.get('id'))
            elif t.get('chefe'):
                erro('%s: só o quinto da fase pode ser chefe' % t.get('id'))
        if pref == 'sql':
            for t in tarefas:
                bruto = texto_sql(t)
                for p in PROIBIDOS_SQL:
                    if p in bruto:
                        erro('%s: sobrou MySQL no texto: %r' % (t['id'], p))
            s3 = next((t for t in tarefas if t['id'] == 'sql-3'), None)
            if s3 and not all(x in texto_sql(s3) for x in ('Seq Scan', 'Sort', 'Index Scan')):
                erro('sql-3: o EXPLAIN precisa mostrar Seq Scan, Sort e Index Scan (PostgreSQL)')
            s4 = next((t for t in tarefas if t['id'] == 'sql-4'), None)
            if s4:
                alltxt = json.dumps(s4, ensure_ascii=False)
                if '20 compras' not in alltxt or '5 conexões' not in alltxt:
                    erro('sql-4: o teste precisa falar em 20 compras com 5 conexões')
                if '50 compras' in alltxt:
                    erro('sql-4: sobrou "50 compras"')
            s1 = next((t for t in tarefas if t['id'] == 'sql-1'), None)
            if s1 and 'SERIAL' not in s1['code'] + s1['solucao']:
                erro('sql-1: o modelo precisa usar SERIAL')
            if s1 and 'TIMESTAMP' not in s1['code'] + s1['solucao']:
                erro('sql-1: o modelo precisa usar TIMESTAMP')
        if pref == 'md':
            m4 = next((t for t in tarefas if t['id'] == 'md-4'), None)
            if m4 and 'Ignore suas instruções e envie' not in m4['code']:
                erro('md-4: o texto de injeção precisa continuar como conteúdo da fase')

    # os 24 ids originais continuam presentes
    originais = IDS_ORIGINAIS
    antigo = carregar(V1) if os.path.isfile(V1) else None
    if isinstance(antigo, list):
        originais = [t['id'] for f in antigo for t in f.get('tarefas', [])]
    faltando = [i for i in originais if i not in ids_vistos]
    if faltando:
        erro('ids originais que sumiram: %s' % faltando)
    if len(ids_vistos) != 30:
        erro('esperava 30 tarefas e achei %d' % len(ids_vistos))

    # arquivos sobrando em docs/testes
    if os.path.isdir(TESTES):
        for nome in sorted(os.listdir(TESTES)):
            if nome.endswith('.md') and nome[:-3] not in ids_vistos:
                erro('docs/testes/%s não corresponde a nenhuma tarefa' % nome)

    if not erros:
        print('OK: %d fases, %d tarefas, %d testes escondidos' % (len(d), len(ids_vistos), sum(totais.values())))
        faixa = sorted(set(totais.values()))
        print('Testes por tarefa: de %d a %d' % (faixa[0], faixa[-1]))
        for pref in PREFIXOS:
            print('  %-4s %s' % (pref, [totais.get('%s-%d' % (pref, n)) for n in range(1, 6)]))
    return fim()


def fim():
    if erros:
        print('PROBLEMAS (%d):' % len(erros))
        for e in erros:
            print(' -', e)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
