#!/usr/bin/env python3
"""Monta docs/dificuldade/<id>.json a partir de docs/dificuldade/fontes/<id>/.

Cada pasta de fontes tem:
  meta.py            textos (visao_geral, pre_requisitos, passos, erros_comuns, glossario, desafio_extra,
                     restricoes, pontos_extra), em um dicionário META;
  facil_1..3.<ext>   esqueletos do modo Fácil (com lacunas ____);
  dificil_1..3.<ext> código mínimo do modo Difícil;
  e1..e3.<ext>       solução comentada de cada etapa (as de etapa k passam nos testes das etapas 1..k).
Os códigos ficam em arquivos de verdade para poderem ser compilados e rodados pelo validar_v2.py."""
import json, os, sys, runpy

AQUI = os.path.dirname(os.path.abspath(__file__))
EXT = {'c': 'c', 'php': 'php', 'js': 'js'}


def ler(p):
    with open(p, encoding='utf-8') as f:
        return f.read().rstrip('\n') + '\n'


def gerar(i):
    pasta = os.path.join(AQUI, 'fontes', i)
    ext = EXT[i.split('-')[0]]
    meta = runpy.run_path(os.path.join(pasta, 'meta.py'))['META']
    lang = i.split('-')[0]
    restr = dict(meta['restricoes'])
    tent = restr.pop('max_tentativas_por_etapa')
    d = {
        'id': i,
        'facil': {
            'visao_geral': meta['visao_geral'],
            'pre_requisitos': meta['pre_requisitos'],
            'codigo_inicial': [ler(os.path.join(pasta, 'facil_%d.%s' % (k, ext))) if ext != 'x' else '' for k in (1, 2, 3)],
            'passos': meta['passos'],
            'erros_comuns': meta['erros_comuns'],
            'glossario': meta['glossario'],
            'solucao_comentada': [ler(os.path.join(pasta, 'e%d.%s' % (k, ext))) for k in (1, 2, 3)],
        },
        'dificil': {
            'codigo_inicial': [ler(os.path.join(pasta, 'dificil_%d.%s' % (k, ext))) for k in (1, 2, 3)],
            'desafio_extra': meta['desafio_extra'],
            'restricoes': dict([('max_tentativas_por_etapa', tent), (lang, restr)]),
            'pontos_extra': meta['pontos_extra'],
        },
    }
    with open(os.path.join(AQUI, i + '.json'), 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write('\n')


if __name__ == '__main__':
    ids = sys.argv[1:] or sorted(n for n in os.listdir(os.path.join(AQUI, 'fontes')) if os.path.exists(os.path.join(AQUI, 'fontes', n, 'meta.py')))
    for i in ids:
        gerar(i)
        print('gerado', i)
