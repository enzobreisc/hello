#!/usr/bin/env python3
"""Valida os roteiros de diálogo do hello.* (docs/dialogos/*.json).

Uso:  python3 docs/dialogos/validar.py [pasta]
Sai com código 1 se houver qualquer erro. Avisos não reprovam.

Confere: esquema (fala, pose, ação, efeito), ids duplicados, vai_para quebrado, nós
inalcançáveis, ciclos, convergência das escolhas (tom muda, resultado não), encadeamento
de anos, ids de tarefa, missão (briefing e recompensa), personagem recorrente (Hello),
anacronismos por termo e ano da cena, e a regra das pessoas reais: só como assunto,
nunca falante, sempre com cartão "Quem foi" e fonte.
Não depende de docs/tarefas.v2.json (os ids estão aqui), mas confere com ele se existir.
As pontes da versão 1 (ponte_asm_sql, ponte_sql_md) seguem as mesmas regras das viagens e ainda
precisam declarar `pula` (as épocas em obras) e explicar o salto em fala ("versão 2").
"""
import json
import re
import sys
from pathlib import Path

PASTA = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent

# Cadeia de épocas, tirada dos protótipos (Abertura, Viagem1..5, Final).
ARQUIVOS = {
    "abertura": dict(tipo="abertura", de=1984, para=1985, ref=[], gancho="asm-1", fase_origem=0),
    "viagem1": dict(tipo="viagem", de=1985, para=1989, ref=["asm-4"], gancho="c-1", fase_origem=1),
    "viagem2": dict(tipo="viagem", de=1989, para=2000, ref=["c-4"], gancho="php-1", fase_origem=2),
    "viagem3": dict(tipo="viagem", de=2000, para=2005, ref=["php-4"], gancho="sql-1", fase_origem=3),
    "viagem4": dict(tipo="viagem", de=2005, para=2015, ref=["sql-4"], gancho="js-1", fase_origem=4),
    "viagem5": dict(tipo="viagem", de=2015, para=2026, ref=["js-4"], gancho="md-1", fase_origem=5),
    "final": dict(tipo="final", de=2026, para=2026, ref=["md-5"], gancho=None, fase_origem=6),
    # Pontes da versão 1 (Assembly, SQL e Agentes de IA): pulam as épocas em obras (C, PHP, JavaScript).
    "ponte_asm_sql": dict(tipo="ponte", de=1985, para=2005, ref=["asm-5"], gancho="sql-1", fase_origem=1,
                          pula=[(1989, "C", 2), (2000, "PHP", 3)]),
    "ponte_sql_md": dict(tipo="ponte", de=2005, para=2026, ref=["sql-5"], gancho="md-1", fase_origem=4,
                         pula=[(2015, "JavaScript", 5)]),
}
CADEIA = ["abertura", "viagem1", "viagem2", "viagem3", "viagem4", "viagem5", "final"]
FASE_DE_ANO = {1985: 1, 1989: 2, 2000: 3, 2005: 4, 2015: 5, 2026: 6}
LINGUAGEM_DA_FASE = {2: "C", 3: "PHP", 5: "JavaScript"}
FASES = {1: "asm", 2: "c", 3: "php", 4: "sql", 5: "js", 6: "md"}
TAREFAS = {f"{p}-{i}" for p in FASES.values() for i in range(1, 6)}  # 1 a 4 e o chefe (-5)

EMOCOES = {"neutro", "alegre", "animado", "curioso", "preocupado", "irritado", "orgulhoso",
           "nostalgico", "surpreso", "serio", "brincalhao", "cansado", "envergonhado",
           "triste", "aliviado", "pensativo", "desconfiado", "panico", "empolgado", "debochado",
           "sincero", "constrangido", "sonolento"}
EFEITOS = {"tom", "som", "camera", "tela", "musica", "pausa", "objeto",
           "tremer", "zoom", "piscar", "interjeicao"}
CENAS = {"saida", "chegada", "cartoes"}
MIDIAS = {"silhueta", "capa_de_livro", "logo", "pagina", "poster", "tela"}
TIPOS_ANOTACAO = {"fato", "evento", "ferramenta", "cultura", "giria", "preco"}
TONS = {"caloroso", "seco", "brincalhao", "curioso", "humilde", "confiante"}
FALANTES_ESPECIAIS = {"narracao", "voce"}

# Termo -> primeiro ano em que pode aparecer na cena (ano da cena do nó).
ANACRONISMOS = {
    "internet": 1991, "e-mail": 1988, "email": 1988, "linux": 1991, "php": 1995, "mysql": 1995,
    "postgres": 1996, "postgresql": 1996, "icq": 1996, "windows 95": 1995, "windows 98": 1998,
    "netscape": 1994, "lan house": 1999, "wi-fi": 1999, "wifi": 1999, "pendrive": 2000,
    "google": 1998, "orkut": 2004, "gmail": 2004, "facebook": 2004, "youtube": 2005,
    "jquery": 2006, "ajax": 2005, "iphone": 2007, "android": 2008, "github": 2008,
    "stack overflow": 2008, "stackoverflow": 2008, "whatsapp": 2009, "uber": 2010,
    "tablet": 2010, "promise": 2012, "nubank": 2013, "react": 2013, "marco civil": 2014,
    "lgpd": 2018, "pix": 2020, "chatgpt": 2022, "copilot": 2021, "agente de ia": 2023,
    "cd-rom": 1987, "mp3": 1995, "dvd": 1996, "celular": 1990, "torpedo": 1999,
    "blog": 1999, "podcast": 2004, "twitter": 2006, "smartphone": 2007, "streaming": 2005,
}
# Pessoas reais: nunca são personagem nem falante. Citar no texto exige cartão "Quem foi".
PESSOAS_REAIS = [
    "torvalds", "linus", "bill gates", "steve jobs", "stallman", "lerdorf", "rasmus", "resig",
    "sarney", "tancredo", "collor", "lula", "dilma", "fernando henrique", "bolsonaro",
    "kernighan", "ritchie", "dijkstra", "hopper", "fregni", "paterson", "christensen", "suess",
    "betinho", "herbert de souza", "codd", "eich", "turing", "weizenbaum", "lovelace",
    "zuckerberg", "musk", "altman", "amodei", "thompson", "wirth", "babbage",
]
VERBOS_FALA = r"(disse|diz|falou|fala|afirma|afirmou|declarou|contou|prometeu|jurou)"


def carregar(caminho):
    with open(caminho, encoding="utf-8") as f:
        return json.load(f)


class Relato:
    def __init__(self):
        self.erros, self.avisos = [], []

    def erro(self, arq, msg):
        self.erros.append(f"[{arq}] {msg}")

    def aviso(self, arq, msg):
        self.avisos.append(f"[{arq}] {msg}")


def termo_no_texto(termo, texto):
    return re.search(r"(?<![\wà-ú])" + re.escape(termo) + r"(?![\wà-ú])", texto, re.I) is not None


def efeitos_de(n):
    ef = n.get("efeito")
    if ef is None:
        return []
    return ef if isinstance(ef, list) else [ef]


def grafo(nos):
    g = {}
    for n in nos:
        alvos = []
        if isinstance(n.get("escolhas"), list):
            alvos += [e.get("vai_para") for e in n["escolhas"] if isinstance(e, dict)]
        if n.get("vai_para") is not None:
            alvos.append(n["vai_para"])
        g[n["id"]] = [a for a in alvos if isinstance(a, str)]
    return g


def alcanca(g, origem):
    visto, pilha = set(), [origem]
    while pilha:
        x = pilha.pop()
        if x in visto or x not in g:
            continue
        visto.add(x)
        pilha.extend(g[x])
    return visto


def tem_ciclo(g):
    cor = {}

    def dfs(x):
        cor[x] = 1
        for y in g.get(x, []):
            if y not in g:
                continue
            if cor.get(y) == 1 or (y not in cor and dfs(y)):
                return True
        cor[x] = 2
        return False

    return any(n not in cor and dfs(n) for n in g)


def validar_efeito(A, i, ef, r):
    if not isinstance(ef, dict) or ef.get("tipo") not in EFEITOS:
        r.erro(A, f"nó {i}: efeito inválido {ef!r} (tipo deve ser um de {sorted(EFEITOS)})")
    elif not isinstance(ef.get("valor"), str) or not ef["valor"]:
        r.erro(A, f"nó {i}: efeito sem 'valor'")


def validar(nome, d, meta, r):
    A = nome
    antes = len(r.erros)
    for campo, tipo in [("id", str), ("tipo", str), ("versao_esquema", int), ("de_ano", int),
                        ("para_ano", int), ("local", str), ("ambientacao", dict), ("saida", dict),
                        ("personagens", list), ("nos", list), ("inicio", str), ("quem_foi", list),
                        ("anotacoes_historicas", list), ("referencia_tarefa", list),
                        ("fase_origem", int), ("gag_da_epoca", str), ("aviso_ficcional", str)]:
        if not isinstance(d.get(campo), tipo):
            r.erro(A, f"campo obrigatório ausente ou com tipo errado: {campo}")
    for campo in ("gancho_proxima_fase", "missao"):
        if campo not in d:
            r.erro(A, f"campo obrigatório ausente: {campo}")
    if len(r.erros) > antes:
        return None
    if d["id"] != nome:
        r.erro(A, f"id '{d['id']}' diferente do nome do arquivo")
    if d["tipo"] != meta["tipo"]:
        r.erro(A, f"tipo deve ser '{meta['tipo']}'")
    if (d["de_ano"], d["para_ano"]) != (meta["de"], meta["para"]):
        r.erro(A, f"anos devem ser {meta['de']} -> {meta['para']}, achei {d['de_ano']} -> {d['para_ano']}")
    if d["fase_origem"] != meta["fase_origem"]:
        r.erro(A, f"fase_origem deve ser {meta['fase_origem']}")
    for alvo, nomealvo in ((d["ambientacao"], "ambientacao"), (d["saida"].get("ambientacao") or {}, "saida.ambientacao")):
        for k in ("visual", "sonora"):
            if not isinstance(alvo.get(k), str) or len(alvo[k]) < 40:
                r.erro(A, f"{nomealvo}.{k} ausente ou curta demais (mín. 40 caracteres)")
    if not isinstance(d["saida"].get("local"), str):
        r.erro(A, "saida.local ausente")

    # personagens
    pers = {}
    for p in d["personagens"]:
        for k in ("id", "nome", "papel", "cor", "humor_padrao", "voz", "bordao", "inspiracao"):
            if not isinstance(p.get(k), str) or not p.get(k):
                r.erro(A, f"personagem {p.get('id')}: campo '{k}' ausente")
        if p.get("id") in pers:
            r.erro(A, f"personagem duplicado: {p.get('id')}")
        pers[p.get("id")] = p
        if isinstance(p.get("cor"), str) and not re.fullmatch(r"#[0-9A-Fa-f]{6}", p["cor"]):
            r.erro(A, f"personagem {p['id']}: cor deve ser #RRGGBB")
        if p.get("humor_padrao") not in EMOCOES:
            r.erro(A, f"personagem {p.get('id')}: humor_padrao inválido")
        if p.get("id") in FALANTES_ESPECIAIS:
            r.erro(A, f"id de personagem reservado: {p['id']}")
        for real in PESSOAS_REAIS:
            if termo_no_texto(real, str(p.get("nome", ""))):
                r.erro(A, f"personagem '{p['nome']}' parece pessoa real; use personagem fictício")
    if not 3 <= len(pers) <= (9 if meta["tipo"] == "final" else 7):
        r.erro(A, f"esperado de 3 a 7 personagens (9 no final), achei {len(pers)}")
    if "hello" not in pers or not pers["hello"].get("recorrente"):
        r.erro(A, "falta o personagem recorrente 'hello' com recorrente: true")

    # quem foi (pessoas reais citadas)
    quem = {}
    for q in d["quem_foi"]:
        for k in ("id", "nome", "anos", "contribuicao", "fonte"):
            if not isinstance(q.get(k), str) or not q.get(k):
                r.erro(A, f"quem_foi {q.get('id')}: campo '{k}' ausente")
        if not isinstance(q.get("aliases"), list) or not q.get("aliases"):
            r.erro(A, f"quem_foi {q.get('id')}: aliases (lista de nomes como aparecem no texto) ausente")
        if "vivo" not in q or q["vivo"] not in (True, False, None):
            r.erro(A, f"quem_foi {q.get('id')}: 'vivo' deve ser true, false ou null (não conferido)")
        if isinstance(q.get("fonte"), str) and not q["fonte"].startswith("http"):
            r.erro(A, f"quem_foi {q.get('id')}: fonte deve ser URL")
        if isinstance(q.get("contribuicao"), str) and len(q["contribuicao"]) > 330:
            r.erro(A, f"quem_foi {q.get('id')}: contribuicao longa demais (2 linhas, máx. 330 caracteres)")
        if q.get("id") in quem:
            r.erro(A, f"quem_foi duplicado: {q.get('id')}")
        quem[q.get("id")] = q
    if not quem:
        r.erro(A, "quem_foi vazio: cada arquivo cita ao menos uma pessoa real como assunto")

    # nós
    nos = d["nos"]
    ids = [n.get("id") for n in nos]
    if len(set(ids)) != len(ids):
        r.erro(A, "ids de nós duplicados: " + ", ".join(sorted({i for i in ids if ids.count(i) > 1})))
    por_id = {n.get("id"): n for n in nos}
    if not 12 <= len(nos) <= 30:
        r.erro(A, f"quantidade de nós {len(nos)} fora de 12-30")
    if d["inicio"] not in por_id:
        r.erro(A, f"inicio '{d['inicio']}' não existe")

    n_escolhas, terminais = 0, []
    n_acao = n_efeito = n_hello = 0
    cartoes = {}
    texto_vis = []
    for n in nos:
        i = n.get("id", "?")
        if not isinstance(n.get("id"), str) or not re.fullmatch(r"[a-z0-9_]+", n.get("id", "")):
            r.erro(A, f"id de nó inválido: {n.get('id')!r}")
        if n.get("cena") not in CENAS:
            r.erro(A, f"nó {i}: cena deve ser uma de {sorted(CENAS)}")
        ano_cena = d["de_ano"] if n.get("cena") == "saida" else d["para_ano"]
        if n.get("falante") not in pers and n.get("falante") not in FALANTES_ESPECIAIS:
            r.erro(A, f"nó {i}: falante '{n.get('falante')}' não existe (pessoa real nunca fala)")
        if n.get("falante") == "hello":
            n_hello += 1
        if n.get("emocao") not in EMOCOES:
            r.erro(A, f"nó {i}: emocao (pose do retrato) inválida '{n.get('emocao')}'")
        t = n.get("texto")
        if not isinstance(t, str) or not t.strip():
            r.erro(A, f"nó {i}: texto vazio")
            continue
        if len(t) > 280:
            r.erro(A, f"nó {i}: texto com {len(t)} caracteres (máx. 280); quebre em dois nós")
        if "  " in t or t != t.strip():
            r.erro(A, f"nó {i}: espaçamento irregular no texto")
        if n.get("falante") in pers and len(t) > 190:
            r.aviso(A, f"nó {i}: fala com {len(t)} caracteres; no estilo curto e rápido, prefira dividir")
        a = n.get("acao")
        if a is not None:
            if not isinstance(a, str) or not 3 <= len(a) <= 150:
                r.erro(A, f"nó {i}: acao (didascália curta) deve ter 3 a 150 caracteres")
            else:
                n_acao += 1
        efs = efeitos_de(n)
        for ef in efs:
            validar_efeito(A, i, ef, r)
        if efs:
            n_efeito += 1
        if "ref_tarefa" in n and n["ref_tarefa"] not in TAREFAS:
            r.erro(A, f"nó {i}: ref_tarefa inválida {n['ref_tarefa']!r}")
        # anacronismo: texto, ação e valores de efeito do nó, no ano da cena
        corpo = " ".join([t, a or ""] + [str(e.get("valor", "")) for e in efs if isinstance(e, dict)])
        if n.get("cena") != "cartoes" or not n.get("cartao"):
            texto_vis.append((i, corpo))
        for termo, desde in ANACRONISMOS.items():
            if ano_cena < desde and termo_no_texto(termo, corpo):
                r.erro(A, f"nó {i}: possível anacronismo '{termo}' (vale a partir de {desde}; cena em {ano_cena})")
        # cartões
        if "cartao" in n:
            q = quem.get(n["cartao"])
            if q is None:
                r.erro(A, f"nó {i}: cartao '{n['cartao']}' não existe em quem_foi")
            else:
                cartoes[n["cartao"]] = cartoes.get(n["cartao"], 0) + 1
                if n.get("cena") != "cartoes":
                    r.erro(A, f"nó {i}: cartão 'Quem foi' deve estar na cena 'cartoes'")
                if n.get("falante") != "narracao":
                    r.erro(A, f"nó {i}: cartão 'Quem foi' é narração, nunca fala de personagem")
                if n.get("midia") not in MIDIAS:
                    r.erro(A, f"nó {i}: midia do cartão deve ser uma de {sorted(MIDIAS)} (sem retrato)")
                if not t.startswith("Quem foi: ") or q["nome"] not in t:
                    r.erro(A, f"nó {i}: texto do cartão deve começar com 'Quem foi: <nome>'")
        elif n.get("cena") == "cartoes" and n.get("id") != d["nos"][-1]["id"]:
            r.aviso(A, f"nó {i}: na cena 'cartoes' só se espera cartão (ou o nó de fecho)")
        # pessoa real nunca tem fala atribuída
        if n.get("falante") in pers and n.get("cartao") is None:
            for real in PESSOAS_REAIS:
                if re.search(re.escape(real) + r"\W+\w*\W*" + VERBOS_FALA + r"\b", t, re.I) or \
                        re.search(r"[“\"][^”\"]{3,}[”\"]\W+" + VERBOS_FALA + r"\W+\w*\W*" + re.escape(real), t, re.I):
                    r.erro(A, f"nó {i}: parece atribuir fala a pessoa real ('{real}'); ela só pode ser assunto")
                elif re.search(re.escape(real) + r"\W+\w*\W*(escreveu|escreve)\W*[:“\"]", t, re.I):
                    r.erro(A, f"nó {i}: citação direta atribuída a pessoa real ('{real}'); use pôster/página com fonte")
        tem_esc, tem_vp = "escolhas" in n, "vai_para" in n
        if tem_esc and tem_vp:
            r.erro(A, f"nó {i}: tem escolhas e vai_para ao mesmo tempo")
        if not tem_esc and not tem_vp:
            r.erro(A, f"nó {i}: sem vai_para nem escolhas (use vai_para: null para encerrar)")
        if tem_esc:
            n_escolhas += 1
            esc = n["escolhas"]
            if not isinstance(esc, list) or not 2 <= len(esc) <= 3:
                r.erro(A, f"nó {i}: escolhas deve ter 2 ou 3 opções")
                continue
            tons = []
            for e in esc:
                if not isinstance(e.get("texto"), str) or not 1 <= len(e["texto"]) <= 110:
                    r.erro(A, f"nó {i}: texto de escolha ausente ou com mais de 110 caracteres")
                if e.get("vai_para") not in por_id:
                    r.erro(A, f"nó {i}: escolha vai_para quebrado -> {e.get('vai_para')!r}")
                ee = e.get("efeito")
                if not (isinstance(ee, dict) and ee.get("tipo") == "tom" and ee.get("valor") in TONS):
                    r.erro(A, f"nó {i}: cada escolha precisa de efeito {{tipo: tom, valor: {sorted(TONS)}}}")
                else:
                    tons.append(ee["valor"])
            if len(set(tons)) != len(tons):
                r.erro(A, f"nó {i}: as opções da escolha precisam de tons diferentes")
        if tem_vp:
            if n["vai_para"] is None:
                terminais.append(i)
            elif n["vai_para"] not in por_id:
                r.erro(A, f"nó {i}: vai_para quebrado -> {n['vai_para']!r}")

    if n_acao < len(nos) * 0.25:
        r.erro(A, f"poucas didascálias: {n_acao}/{len(nos)} nós com acao (mínimo 25%)")
    if n_efeito < 5:
        r.erro(A, f"poucos efeitos de cena: {n_efeito} (mínimo 5)")
    if n_hello < 4:
        r.erro(A, f"Hello fala em só {n_hello} nós (mínimo 4)")
    for qid in quem:
        if cartoes.get(qid, 0) != 1:
            r.erro(A, f"quem_foi '{qid}' precisa de exatamente 1 nó-cartão (achei {cartoes.get(qid, 0)})")
    if meta["tipo"] in ("viagem", "ponte") and not 1 <= n_escolhas <= 2:
        r.erro(A, f"pontos de escolha: {n_escolhas} (esperado 1 a 2)")
    if meta["tipo"] not in ("viagem", "ponte") and not 1 <= n_escolhas <= 2:
        r.erro(A, f"pontos de escolha: {n_escolhas} (esperado 1 a 2)")
    if len(terminais) != 1:
        r.erro(A, f"deve haver exatamente 1 nó final (vai_para: null); achei {len(terminais)}: {terminais}")

    g = grafo([n for n in nos if isinstance(n.get("id"), str)])
    if d["inicio"] in g:
        vivos = alcanca(g, d["inicio"])
        for i in g:
            if i not in vivos:
                r.erro(A, f"nó inalcançável: {i}")
        if tem_ciclo(g):
            r.erro(A, "o grafo tem ciclo (o roteiro deve ser acíclico)")
        for i in vivos:
            if terminais and terminais[0] not in alcanca(g, i):
                r.erro(A, f"nó {i} não chega ao nó final")
        for n in nos:
            if isinstance(n.get("escolhas"), list) and len(n["escolhas"]) >= 2:
                alvos = [e.get("vai_para") for e in n["escolhas"] if e.get("vai_para") in g]
                if len(set(alvos)) < len(alvos):
                    r.erro(A, f"nó {n['id']}: duas opções vão para o mesmo nó; cada uma precisa de uma réplica própria")
                conj = [alcanca(g, a) for a in alvos]
                comum = set.intersection(*conj) if conj else set()
                if not comum:
                    r.erro(A, f"nó {n['id']}: as opções não reconvergem (a escolha mudaria o resultado)")
                elif terminais and comum == {terminais[0]}:
                    r.aviso(A, f"nó {n['id']}: as opções só se encontram no nó final")

    # ordem das cenas: saida -> chegada -> cartoes (no caminho principal)
    ordem_cena = {"saida": 0, "chegada": 1, "cartoes": 2}
    for a_, bs in g.items():
        for b_ in bs:
            if ordem_cena.get(por_id[b_].get("cena"), 9) < ordem_cena.get(por_id[a_].get("cena"), 0):
                r.erro(A, f"nó {a_} -> {b_}: a cena volta atrás (saida -> chegada -> cartoes)")

    # referência à tarefa resolvida, missão e gancho
    if d["referencia_tarefa"] != meta["ref"]:
        r.erro(A, f"referencia_tarefa deve ser {meta['ref']}")
    for t in d["referencia_tarefa"]:
        if t not in TAREFAS:
            r.erro(A, f"referencia_tarefa inválida: {t}")
        elif not any(n.get("ref_tarefa") == t and n.get("cena") == "saida" for n in nos):
            r.erro(A, f"nenhum nó da cena 'saida' cita a tarefa {t} (use ref_tarefa)")
    gp, ms = d["gancho_proxima_fase"], d["missao"]
    if meta["gancho"] is None:
        if gp is not None:
            r.erro(A, "o final não tem gancho_proxima_fase (use null)")
        if ms is not None:
            r.erro(A, "o final não tem missao (use null)")
    else:
        if not isinstance(gp, dict) or gp.get("tarefa") != meta["gancho"] or not isinstance(gp.get("texto"), str) \
                or gp.get("no") not in por_id:
            r.erro(A, f"gancho_proxima_fase precisa de tarefa='{meta['gancho']}', texto e no (id de nó existente)")
        elif por_id[gp["no"]].get("ref_tarefa") != meta["gancho"] or por_id[gp["no"]].get("cena") != "chegada":
            r.erro(A, f"o nó do gancho ({gp['no']}) precisa estar na cena 'chegada' com ref_tarefa='{meta['gancho']}'")
        if not isinstance(ms, dict) or not isinstance(ms.get("titulo"), str):
            r.erro(A, "missao precisa de titulo, briefing_no e recompensa")
        else:
            if isinstance(gp, dict) and ms.get("briefing_no") != gp.get("no"):
                r.erro(A, "missao.briefing_no deve ser o mesmo nó do gancho")
            rc = ms.get("recompensa")
            if not isinstance(rc, dict) or not isinstance(rc.get("texto"), str) or rc.get("no") not in por_id \
                    or por_id[rc["no"]].get("cena") != "saida":
                r.erro(A, "missao.recompensa precisa de texto e no (nó da cena 'saida')")

    # pontes: declaram as épocas puladas e explicam o salto em fala
    if meta["tipo"] == "ponte":
        esperado = [{"ano": a, "linguagem": l, "fase": f} for a, l, f in meta["pula"]]
        if d.get("pula") != esperado:
            r.erro(A, f"pula deve ser {esperado}")
        for p_ in esperado:
            if not meta["de"] < p_["ano"] < meta["para"]:
                r.erro(A, f"pula {p_['ano']} fora do intervalo da ponte")
            ditos = [n_["id"] for n_ in nos if n_.get("cena") in ("saida", "chegada") and n_.get("falante") in pers
                     and termo_no_texto(p_["linguagem"], n_.get("texto", ""))]
            if not ditos and p_["linguagem"] != "PHP" and p_["linguagem"] != "C":
                r.erro(A, f"nenhuma fala cita a época pulada ({p_['linguagem']})")
        falas_versao2 = [n_["id"] for n_ in nos if n_.get("falante") == "hello" and re.search(r"versão 2", n_.get("texto", ""), re.I)]
        if not falas_versao2:
            r.erro(A, "Hello precisa explicar o salto em fala (uma fala dele com 'versão 2')")
        if "C" in [p_["linguagem"] for p_ in esperado] and not any(
                re.search(r"\bC\b", n_.get("texto", "")) and n_.get("falante") in pers for n_ in nos):
            r.erro(A, "nenhuma fala cita a época pulada (C)")
        if "PHP" in [p_["linguagem"] for p_ in esperado] and not any(
                termo_no_texto("PHP", n_.get("texto", "")) for n_ in nos if n_.get("falante") in pers):
            r.erro(A, "nenhuma fala cita a época pulada (PHP)")

    # anotações históricas (só com fonte)
    anot = d["anotacoes_historicas"]
    if len(anot) < 2:
        r.erro(A, f"anotacoes_historicas: mínimo 2, achei {len(anot)}")
    aids = set()
    for a in anot:
        for k in ("id", "fato", "fonte", "tipo"):
            if not isinstance(a.get(k), str) or not a[k]:
                r.erro(A, f"anotação {a.get('id')}: campo '{k}' ausente")
        if a.get("tipo") not in TIPOS_ANOTACAO:
            r.erro(A, f"anotação {a.get('id')}: tipo deve ser um de {sorted(TIPOS_ANOTACAO)}")
        if not isinstance(a.get("ano"), int):
            r.erro(A, f"anotação {a.get('id')}: ano ausente")
        elif a["ano"] > d["para_ano"]:
            r.erro(A, f"anotação {a['id']}: ano {a['ano']} é posterior à cena ({d['para_ano']})")
        if isinstance(a.get("fonte"), str) and not (a["fonte"].startswith("http") or a["fonte"].startswith("docs/")):
            r.erro(A, f"anotação {a['id']}: fonte deve ser URL ou arquivo docs/ (fato sem fonte não entra)")
        if a.get("id") in aids:
            r.erro(A, f"anotação duplicada: {a.get('id')}")
        aids.add(a.get("id"))
        for ref in a.get("nos", []):
            if ref not in por_id:
                r.erro(A, f"anotação {a.get('id')}: nó inexistente {ref}")
        if not a.get("nos"):
            r.aviso(A, f"anotação {a.get('id')} não aponta para nenhum nó")
    for q in quem.values():
        for ref in q.get("nos", []):
            if ref not in por_id:
                r.erro(A, f"quem_foi {q['id']}: nó inexistente {ref}")

    # pessoas reais citadas precisam ter cartão; cartão precisa ser citado
    nomes_cartao = [x.lower() for q in quem.values() for x in [q.get("nome", "")] + list(q.get("aliases", []))]
    for real in PESSOAS_REAIS:
        achou = [i for i, corpo in texto_vis if termo_no_texto(real, corpo)]
        if achou and not any(real in nm for nm in nomes_cartao):
            r.erro(A, f"'{real}' é citado (nós {achou[:3]}) mas não tem cartão em quem_foi")
    for q in quem.values():
        if not any(termo_no_texto(al, corpo) for al in q.get("aliases", []) for _, corpo in texto_vis):
            r.aviso(A, f"quem_foi {q['id']}: ninguém cita esse nome nas cenas (cartão sem assunto)")
    return {"nos": len(nos), "escolhas": n_escolhas, "pers": len(pers), "anot": len(anot),
            "quem": len(quem), "hello": n_hello, "efeitos": n_efeito, "acoes": n_acao}


def main():
    r = Relato()
    resumo = {}
    dados = {}
    so = [a for a in sys.argv[2:]] if len(sys.argv) > 2 else None
    for nome, meta in ARQUIVOS.items():
        if so and nome not in so:
            continue
        caminho = PASTA / f"{nome}.json"
        if not caminho.exists():
            r.erro(nome, "arquivo não existe")
            continue
        try:
            dados[nome] = carregar(caminho)
        except json.JSONDecodeError as e:
            r.erro(nome, f"JSON inválido: {e}")
            continue
        res = validar(nome, dados[nome], meta, r)
        if res:
            resumo[nome] = res
    for a, b in zip(CADEIA, CADEIA[1:]):
        if a in dados and b in dados and dados[a].get("para_ano") != dados[b].get("de_ano"):
            r.erro(b, f"de_ano {dados[b].get('de_ano')} não continua o para_ano {dados[a].get('para_ano')} de {a}")
    # as pontes começam e terminam nas mesmas épocas das viagens que substituem
    for nome_p, a, b in (("ponte_asm_sql", "viagem1", "viagem3"), ("ponte_sql_md", "viagem4", "viagem5")):
        if nome_p in dados and a in dados and b in dados:
            if dados[nome_p].get("de_ano") != dados[a].get("de_ano") or dados[nome_p].get("para_ano") != dados[b].get("para_ano"):
                r.erro(nome_p, f"anos da ponte não casam com {a} e {b}")
    tj = PASTA.parent / "tarefas.v2.json"
    if tj.exists():
        reais = {t["id"] for f in carregar(tj) for t in f["tarefas"]}
        if reais != TAREFAS:
            r.erro("tarefas.v2.json", f"ids divergem do validador: {sorted(reais ^ TAREFAS)}")
    else:
        r.aviso("tarefas.v2.json", "docs/tarefas.v2.json não está neste checkout; ids conferidos só contra a lista interna")

    print("hello.* · validação dos diálogos")
    for nome, s in resumo.items():
        print(f"  {nome:9} nós={s['nos']:2}  escolhas={s['escolhas']}  personagens={s['pers']}  hello={s['hello']:2}  "
              f"efeitos={s['efeitos']:2}  ações={s['acoes']:2}  quem_foi={s['quem']}  anotações={s['anot']}")
    for a in r.avisos:
        print("  aviso:", a)
    for e in r.erros:
        print("  ERRO:", e)
    if r.erros:
        print(f"\nFALHOU: {len(r.erros)} erro(s), {len(r.avisos)} aviso(s)")
        sys.exit(1)
    print(f"\nOK: {len(resumo)} arquivos, 0 erros, {len(r.avisos)} aviso(s)")


if __name__ == "__main__":
    main()
