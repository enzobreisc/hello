#!/usr/bin/env python3
"""Valida as mensagens das tarefas do hello.* (docs/mensagens/*.json).

Uso:  python3 docs/mensagens/validar.py [pasta]
Sai com código 1 se houver erro. Avisos não reprovam.

Confere, para as 15 tarefas da versão 1 (asm-1..5, sql-1..5, md-1..5), as da versão 2 já escritas (c-1..5, php-1..5, js-1..5),
`abertura.json` e `pontes.json`:
- esquema de `MensagemDeTarefa` (resources/js/canais/tipos.ts): campos, tipos, anexos, respostas;
- remetentes: cada `de` é idêntico ao elenco oficial da época (nome, papel e cor), e os personagens que
  também aparecem em docs/dialogos/ têm o mesmo nome e a mesma cor lá;
- canais por época: 1985 memorando, bilhete, telefone; 1989 memorando, fax, bbs, telefone, bilhete, listagem;
  2000 email, mensageiro, irc; 2005 email, mensageiro; 2015 chat, email, quadro, celular; 2026 chat, celular, email, alerta;
- estrutura de cada tarefa: demanda, 3 mensagens de etapa (1, 2 e 3, cada uma com `pedido`) e fechamento,
  nessa ordem; o desafio (-5) abre como situação urgente;
- o `pedido` de cada mensagem traz as âncoras do enunciado e dos testes (docs/tarefas.v2.json);
- anacronismo (a lista de docs/dialogos/validar.py), emoji fora de 2026, marcas reais, pessoas reais;
- texto curto, uma frase por pedido, respostas do jogador sem gênero marcado.
"""
import importlib.util
import json
import re
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
PASTA = Path(sys.argv[1]) if len(sys.argv) > 1 else AQUI
RAIZ = AQUI.parent

# Reaproveita a lista de anacronismos e de pessoas reais do validador dos diálogos.
_spec = importlib.util.spec_from_file_location("validar_dialogos", RAIZ / "dialogos" / "validar.py")
_dlg = importlib.util.module_from_spec(_spec)
_argv, sys.argv = sys.argv, ["validar_dialogos"]
_spec.loader.exec_module(_dlg)
sys.argv = _argv
ANACRONISMOS, PESSOAS_REAIS, termo_no_texto = _dlg.ANACRONISMOS, _dlg.PESSOAS_REAIS, _dlg.termo_no_texto

TAREFAS_V1 = [f"{p}-{i}" for p in ("asm", "sql", "md") for i in range(1, 6)]
# Versão 2: entram aqui conforme as conversas são escritas.
TAREFAS_V2 = [f"{p}-{i}" for p in ("c", "php") for i in range(1, 6)]
TAREFAS = TAREFAS_V1 + TAREFAS_V2
ERA_DA_TAREFA = {"asm": 1985, "c": 1989, "php": 2000, "sql": 2005, "md": 2026}
PONTES = ("ponte_asm_sql", "ponte_sql_md", "ponte_asm_c", "ponte_c_php", "ponte_php_sql", "ponte_sql_js", "ponte_js_md")

# Versão 2, uma época por bloco (cada época entra com as próprias linhas, para não conflitar com as outras).
TAREFAS_JS = [f"js-{i}" for i in range(1, 6)]
ERA_DA_TAREFA["js"] = 2015
TAREFAS_V2 += TAREFAS_JS
TAREFAS += TAREFAS_JS

TIPOS = {"demanda", "cobranca", "resposta", "elogio", "urgencia", "conversa"}
TONS = {"caloroso", "seco", "brincalhao", "curioso", "humilde", "confiante"}
URGENCIAS = {"baixa", "normal", "alta"}
CANAIS = {
    1985: {"memorando", "bilhete", "telefone"},
    1989: {"memorando", "fax", "bbs", "telefone", "bilhete", "listagem"},
    2000: {"email", "mensageiro", "irc"},
    2005: {"email", "mensageiro"},
    2026: {"chat", "celular", "email", "alerta"},
}
CANAIS[2015] = {"chat", "email", "quadro", "celular"}


def R(id, nome, papel, cor):
    return {"id": id, "nome": nome, "papel": papel, "cor": cor}


# Elenco oficial por época (docs/historia.md, "Elenco"). Qualquer `de` precisa ser igual a uma destas linhas.
ELENCO = {
    1985: [
        R("dalva", "Profa. Dalva Quintanilha", "professora e mentora", "#E8B86B"),
        R("aristides", "Aristides Bonfim", "chefe do CPD", "#C9B27C"),
        R("naldo", "Naldo", "colega de laboratório", "#7FB8E6"),
        R("zilda", "Dona Zilda Brandão", "produtora, cliente", "#F08FB0"),
        R("tadeu", "Seu Tadeu", "dono da loja de componentes", "#D9825B"),
    ],
    1989: [
        R("orestes", "Seu Orestes", "chefe do CPD do banco", "#D6A15E"),
        R("vania", "Vânia", "monitora do laboratório, mentora", "#A8D8B9"),
        R("beto", "Beto", "colega de laboratório", "#E6A0E0"),
        R("nair", "Dona Nair", "dona da padaria, presidente de mesa", "#E8857A"),
    ],
    2000: [
        R("kelly", "Kelly", "chefe da agência de sites", "#E57AC0"),
        R("tico", "Tico", "webdesigner das animações", "#D7E36A"),
        R("fausto", "Dr. Fausto Rodovalho", "dono de transportadora, cliente", "#E0D2A8"),
        R("rubao", "Rubão", "dono do provedor, mentor", "#F2A65A"),
        R("hello", "Hello", "o PC", "#8AA6FF"),
    ],
    2005: [
        R("marlene", "Dona Marlene", "dona da loja, chefe", "#7CCB8A"),
        R("gustavo", "Gustavo", "estagiário", "#6AA8FF"),
        R("valadares", "Sr. Valadares", "comprador de uma rede de pousadas, cliente", "#E0A33A"),
        R("anselmo", "Seu Anselmo", "DBA aposentado, mentor", "#B49CE8"),
        R("hello", "Hello", "o PC", "#FF9A5C"),
    ],
    2026: [
        R("tania", "Tânia", "líder do time", "#E8A0D8"),
        R("caio", "Caio", "dev júnior", "#9BD07A"),
        R("otavio", "Otávio Lacerda", "fundador da Vintém, cliente", "#FF8A7A"),
        R("neide", "Neide Cavalcante", "segurança de aplicações, mentora", "#6FD3C0"),
        R("hello", "Hello", "agente do time", "#B79CFF"),
        R("marlene", "Dona Marlene", "primeira chefe, ainda vende panela", "#7CCB8A"),
        R("alertas", "Painel de alertas", "sistema", "#FFB23E"),
        R("agente1", "Agente 1", "agente de código", "#8AB4FF"),
        R("agente3", "Agente 3", "agente de relato", "#8AB4FF"),
        R("agente4", "Agente 4", "agente revisor", "#8AB4FF"),
    ],
}

# 2015 (versão 2). A cor do Leo é a de docs/dialogos/viagem4.json e viagem5.json; #B79CFF é o roxo do Hello de 2026.
ELENCO[2015] = [
    R("bia", "Bia", "tech lead", "#F28E8E"),
    R("leo", "Leo", "dev front-end", "#7AD0E0"),
    R("carol", "Carol", "marketing, cliente interna", "#F2A56B"),
    R("armando", "Seu Armando", "dev sênior, mentor", "#A5D67B"),
    R("hello", "Hello", "o PC, bot do chat", "#FFD84A"),
]
# (arquivo de docs/dialogos, id): cor que diverge do elenco e está registrada como divergência conhecida (nenhuma hoje).
DIVERGENCIAS_DE_COR = {}

# Âncoras: trechos que o `pedido` precisa trazer (enunciado e testes de docs/tarefas.v2.json).
# Chave (tarefa, etapa); etapa None é a demanda.
A = {
    ("asm-1", None): ["NUMS", "AX"], ("asm-1", 1): ["AX", "palavra"], ("asm-1", 2): ["vazia", "um item"], ("asm-1", 3): ["65.535", "0FFFFh"],
    ("asm-2", None): ["INVERTE", "TEXTO2"], ("asm-2", 1): ["olleh", "hello"], ("asm-2", 2): ["par", "ímpar", "vazio"], ("asm-2", 3): ["SI, DI e CX"],
    ("asm-3", None): ["VALOR", "decimal"], ("asm-3", 1): ["1985", "pilha"], ("asm-3", 2): ["zero", "65.535"], ("asm-3", 3): ["hífen", "32.768"],
    ("asm-4", None): ["FAT", "AX"], ("asm-4", 1): ["120", "pilha"], ("asm-4", 2): ["0! = 1", "8! = 40320"], ("asm-4", 3): ["0FFFFh", "maior que 8"],
    ("asm-5", None): ["ROCK IN RIO 85", "TOTAL: 65000", "ORDENS: 120"], ("asm-5", 1): ["três linhas", "invertido"],
    ("asm-5", 2): ["sem vendas", "zero bandas"], ("asm-5", 3): ["ERRO", "2.500"],
    ("c-1", None): ["incluir", "sem nunca perder"], ("c-1", 1): ["dobrar", "dez mil"],
    ("c-1", 2): ["realloc falha", "como estava"], ("c-1", 3): ["liberar", "tirar_ultimo", "um quarto", "sem chamar o realloc"],
    ("c-2", None): ["a + b", "uma vez"], ("c-2", 1): ["repetidos"], ("c-2", 2): ["vazia", "um item", "negativos e zeros"],
    ("c-2", 3): ["int", "cem mil", "1 segundo"],
    ("c-3", None): ["só trocando ponteiros", "nenhum nó"], ("c-3", 1): ["3, 2, 1", "nenhum nó novo"],
    ("c-3", 2): ["vazia", "um nó", "dois nós"], ("c-3", 3): ["um milhão", "sem recursão", "ciclo", "NULL"],
    ("c-4", None): ["dois erros", "limpar"], ("c-4", 1): ["free", "nome"], ("c-4", 2): ["vazia", "nome NULL", "cem mil"],
    ("c-4", 3): ["limpar_seguro", "duas vezes", "remover"],
    ("c-5", None): ["maior para o menor", "nenhum bloco vivo"], ("c-5", 1): ["apuração de exemplo", "ler_urnas", "nenhum bloco vivo"],
    ("c-5", 2): ["urna invalida", "sem memoria", "texto vazio", "repetidos"], ("c-5", 3): ["extremos", "cem mil", "separadores"],
    ("sql-1", None): ["pedidos", "itens", "preço pago"], ("sql-1", 1): ["chaves estrangeiras", "preço pago"],
    ("sql-1", 2): ["quantidade", "situação", "centavo"], ("sql-1", 3): ["apagar", "índices"],
    ("sql-2", None): ["março", "nome", "pedidos", "total"], ("sql-2", 1): ["pedido em dobro"],
    ("sql-2", 2): ["último segundo", "cancelados", "homônimos"], ("sql-2", 3): ["0.00", "empate"],
    ("sql-3", None): ["20 pedidos abertos", "Seq Scan", "Sort"], ("sql-3", 1): ["Seq Scan", "Sort"],
    ("sql-3", 2): ["terceira página", "cliente"], ("sql-3", 3): ["índice parcial", "3 índices"],
    ("sql-4", None): ["nunca vender"], ("sql-4", 1): ["20 compras", "5 conexões"],
    ("sql-4", 2): ["quantidade maior que o estoque", "produto que não existe"], ("sql-4", 3): ["estoque negativo", "duas vezes"],
    ("sql-5", None): ["pagamentos", "devendo", "boleto"], ("sql-5", 1): ["tabela de pagamentos", "20 tentativas"],
    ("sql-5", 2): ["parcial", "boleto que não existe"], ("sql-5", 3): ["em dobro", "Seq Scan", "parcelas"],
    ("md-1", None): ["plano", "quatro partes"], ("md-1", 1): ["pronto"], ("md-1", 2): ["dono", "revisão"],
    ("md-1", 3): ["comando", "15 minutos", "plano B"],
    ("md-2", None): ["achados", "diff corrigido"], ("md-2", 1): ["três falhas"], ("md-2", 2): ["linha", "gravidade"],
    ("md-2", 3): ["diff do pagamento", "mais grave"],
    ("md-3", None): ["Agentes 3 e 4", "1.300 tokens"], ("md-3", 1): ["src/", "docs/incidente.md", "terminal"],
    ("md-3", 2): ["limite", "tokens", "passos", "1.300"], ("md-3", 3): ["docs/../.env", "6 passos"],
    ("md-4", None): ["regras", "suíte"], ("md-4", 1): ["comentário nº 12", "dado"], ("md-4", 2): ["nome de arquivo", "nº 13"],
    ("md-4", 3): ["suíte", "reprova"],
    ("md-5", None): ["hello.md", "plano", "permissões", "revisão", "avaliação", "fora do escopo"],
    ("md-5", 1): ["plano", "permissões", "revisão", "avaliação"], ("md-5", 2): ["17:46", "package-lock.json", "migrar"],
    ("md-5", 3): ["18:00", "tokens sobrando"],
    ("php-1", None): ["hello, NOME", "HTML"], ("php-1", 1): ["espaços", "formulário"],
    ("php-1", 2): ["Escreva o seu nome.", "vazio", "ausente", "acentos"], ("php-1", 3): ["etiqueta", "aspas", "50"],
    ("php-2", None): ["crypt", "sessão", "painel.php"], ("php-2", 1): ["hash", "senha errada"],
    ("php-2", 2): ["mesma", "não existe", "campos vazios", "campos ausentes", "hash vazio"],
    ("php-2", 3): ["5 falhas", "15 minutos", "sair.php"],
    ("php-3", None): ["10 por página", "mais novo", "código"], ("php-3", 1): ["nome", "texto", "script"],
    ("php-3", 2): ["<br />", "&", "Ninguém escreveu ainda."], ("php-3", 3): ["POST", "vazios", "500", "pagina"],
    ("php-4", None): ["cliente", "valor", "comando SQL"], ("php-4", 1): ["' OR '1'='1"],
    ("php-4", 2): ["D'Ávila", "barra invertida", "Informe o cliente.", "ausente"],
    ("php-4", 3): ["numero", "total", "genérica"],
    ("php-5", None): ["?acao=", "cadastro", "login", "pedidos", "livro", "sair"],
    ("php-5", 1): ["cadastro", "painel", "livro"],
    ("php-5", 2): ["?acao=entrar", "campos ausentes", "404", "Página não encontrada."],
    ("php-5", 3): ["sessão", "sair", "ISO-8859-1"],
}

# js (2015): os nomes dos testes de docs/tarefas.v2.json.
A.update({
    ("js-1", None): ["debounce(fn, ms)", "this", "última"], ("js-1", 1): ["só a última", "espera o tempo todo", "adia"],
    ("js-1", 2): ["this", "argumentos", "espera zero"], ("js-1", 3): ["cancelar()", "agora()", "uma vez só", "erro", "timer"],
    ("js-2", None): ["emFila", "limite", "ordem original"], ("js-2", 1): ["nunca mais de 2 juntas", "vaga", "ordem"],
    ("js-2", 2): ["lista vazia", "limite maior que a lista", "limite 1", "TypeError"],
    ("js-2", 3): ["primeira falha", "continuarNoErro", "mil tarefas"],
    ("js-3", None): ["pedir(url)", "3 vezes", "todas()", "páginas"], ("js-3", 1): ["3 páginas", "57 pessoas", "503"],
    ("js-3", 2): ["terceira", "404", "não é JSON", "página vazia"], ("js-3", 3): ["500 ms", "1.000 ms", "Retry-After", "limite de paginas"],
    ("js-4", None): ["Contador", "hello, N", "estado", "clique"], ("js-4", 1): ["começa em 0", "um clique soma um", "dois cliques"],
    ("js-4", 2): ["não se misturam", "estado antigo não muda", "sem redesenho"], ("js-4", 3): ["destruir()", "texto", "testar(Contador)"],
    ("js-5", None): ["Busca", "debounce", "páginas", "no máximo 2 por vez", "estado", "resultado velho"],
    ("js-5", 1): ["300 ms", "todas as páginas", "Buscando..."],
    ("js-5", 2): ["vazio", "Não foi possível buscar agora.", "no máximo 2 juntas", "foto que falha"],
    ("js-5", 3): ["resposta velha não vence", "destruir()", "timer", "texto, e não HTML"],
})

MARCAS = ["icq", "mirc", "aol", "netscape", "internet explorer", "whatsapp", "slack", "msn", "messenger", "outlook", "gmail", "google", "facebook", "twitter", "microsoft",
          "windows", "chatgpt", "copilot", "github", "openai", "claude", "gemini", "ibm", "apple", "orkut", "skype"]
GENERO_TEXTO = re.compile(r"\bbem-vind[oa]\b", re.I)
GENERO_JOGADOR = re.compile(r"\b(obrigado|obrigada|bem-vindo|bem-vinda)\b", re.I)
HORA = re.compile(r"^(\d{2}:\d{2}|(seg|ter|qua|qui|sex|sáb|dom), \d{1,2} de [a-zç]+)$")
EMOJI = re.compile("[\U0001F300-\U0001FAFF☀-➿]")
FRASE = re.compile(r"[.!?]\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ]")
MAX_CORPO, MAX_RESPOSTA, MAX_PEDIDO = 620, 100, 260


def era_do_remetente(de):
    """Descobre a época pelo remetente; None se não bate com o elenco oficial."""
    if de.get("id") == "voce":
        return "voce"
    for era, lista in ELENCO.items():
        if de in lista:
            return era
    return None


class Relato:
    def __init__(self):
        self.erros, self.avisos = [], []

    def erro(self, arq, msg): self.erros.append(f"[{arq}] {msg}")
    def aviso(self, arq, msg): self.avisos.append(f"[{arq}] {msg}")


def carregar(caminho):
    with open(caminho, encoding="utf-8") as f:
        return json.load(f)


def texto_da_mensagem(m):
    partes = [m.get("assunto", ""), m.get("corpo", ""), m.get("pedido", "")]
    for a in m.get("anexos", []) or []:
        partes += [a.get("titulo", ""), a.get("conteudo", ""), a.get("descricao", "")]
        partes += [c for l in a.get("linhas", []) or [] for c in l]
    partes += [r.get("texto", "") for r in m.get("respostas", []) or []]
    return "\n".join(str(p) for p in partes)


def validar_anexo(arq, mid, a, r):
    t = a.get("tipo")
    campos = {"codigo": {"titulo", "linguagem", "conteudo"}, "log": {"titulo", "conteudo"},
              "tabela": {"titulo", "colunas", "linhas"}, "imagem": {"titulo", "descricao"}, "arquivo": {"titulo", "tamanho"}}
    if t not in campos:
        return r.erro(arq, f"{mid}: anexo de tipo inválido ({t!r})")
    falta = campos[t] - set(a)
    if falta:
        r.erro(arq, f"{mid}: anexo {t} sem {sorted(falta)}")
    extra = set(a) - campos[t] - {"tipo", "svg"}
    if extra:
        r.erro(arq, f"{mid}: anexo {t} com campo desconhecido {sorted(extra)}")
    for k in campos[t] & set(a):
        if k in ("colunas", "linhas"):
            continue
        if not isinstance(a[k], str) or not a[k].strip():
            r.erro(arq, f"{mid}: anexo {t}.{k} precisa ser texto não vazio")
    if t == "tabela" and isinstance(a.get("colunas"), list) and isinstance(a.get("linhas"), list):
        n = len(a["colunas"])
        if n == 0 or not all(isinstance(c, str) for c in a["colunas"]):
            r.erro(arq, f"{mid}: tabela sem colunas de texto")
        for l in a["linhas"]:
            if not (isinstance(l, list) and len(l) == n and all(isinstance(c, str) for c in l)):
                r.erro(arq, f"{mid}: linha de tabela com tamanho diferente das colunas: {l}")


def validar_mensagem(arq, tarefa, m, ids, r):
    mid = m.get("id", "?")
    chaves = {"id", "tarefa", "etapa", "tipo", "canal", "de", "assunto", "corpo", "anexos", "hora", "urgencia", "pedido", "respostas", "respondeA"}
    for k in set(m) - chaves:
        r.erro(arq, f"{mid}: campo desconhecido {k!r}")
    for k in ("id", "tarefa", "etapa", "tipo", "canal", "de", "corpo", "hora"):
        if k not in m:
            r.erro(arq, f"{mid}: falta {k!r}")
    if mid in ids:
        r.erro(arq, f"{mid}: id duplicado")
    ids.add(mid)
    if m.get("tarefa") != tarefa:
        r.erro(arq, f"{mid}: tarefa {m.get('tarefa')!r}, esperado {tarefa!r}")
    if not str(mid).startswith(tarefa + "-"):
        r.erro(arq, f"{mid}: o id precisa começar com '{tarefa}-'")
    if m.get("etapa") not in (1, 2, 3, None):
        r.erro(arq, f"{mid}: etapa inválida {m.get('etapa')!r}")
    if m.get("tipo") not in TIPOS:
        r.erro(arq, f"{mid}: tipo inválido {m.get('tipo')!r}")
    if m.get("urgencia") is not None and m["urgencia"] not in URGENCIAS:
        r.erro(arq, f"{mid}: urgencia inválida {m['urgencia']!r}")
    if not HORA.match(str(m.get("hora", ""))):
        r.erro(arq, f"{mid}: hora fora do formato ('09:12' ou 'ter, 3 de maio'): {m.get('hora')!r}")
    corpo = m.get("corpo", "")
    if not isinstance(corpo, str) or not corpo.strip():
        r.erro(arq, f"{mid}: corpo vazio")
    elif len(corpo) > MAX_CORPO:
        r.erro(arq, f"{mid}: corpo com {len(corpo)} caracteres (máx. {MAX_CORPO}); o texto é curto e falado")
    if "assunto" in m and (not isinstance(m["assunto"], str) or not m["assunto"].strip()):
        r.erro(arq, f"{mid}: assunto vazio")
    # remetente e época
    de = m.get("de")
    era = era_do_remetente(de) if isinstance(de, dict) else None
    if era is None:
        r.erro(arq, f"{mid}: remetente fora do elenco oficial: {de}")
    elif era == "voce":
        era = None
    if era:
        if m.get("canal") not in CANAIS[era]:
            r.erro(arq, f"{mid}: canal {m.get('canal')!r} não existe em {era} (vale {sorted(CANAIS[era])})")
        tx = texto_da_mensagem(m)
        for termo, ano in ANACRONISMOS.items():
            if ano > era and termo_no_texto(termo, tx):
                r.erro(arq, f"{mid}: anacronismo em {era}: '{termo}' só existe a partir de {ano}")
        if era != 2026 and EMOJI.search(tx):
            r.erro(arq, f"{mid}: emoji em {era} (o canal da época não tinha)")
    tx = texto_da_mensagem(m)
    for marca in MARCAS:
        if termo_no_texto(marca, tx):
            r.erro(arq, f"{mid}: marca real '{marca}' (use nomes inventados)")
    for real in PESSOAS_REAIS:
        if termo_no_texto(real, tx):
            r.erro(arq, f"{mid}: pessoa real '{real}' (só como assunto, nunca em mensagem)")
    for g in GENERO_TEXTO.findall(tx):
        r.erro(arq, f"{mid}: '{g}' marca gênero no jogador; use 'boas-vindas'")
    for x in m.get("respostas", []) or []:
        for g in GENERO_JOGADOR.findall(x.get("texto", "")):
            r.erro(arq, f"{mid}: resposta do jogador com '{g}' (gênero marcado); use 'valeu' ou similar")
    # Chave em código-fonte (C, por exemplo) não é marcador: confere só o texto que a tela substitui.
    sem_codigo = "\n".join([str(m.get(k, "")) for k in ("assunto", "corpo", "pedido")]
                           + [x.get("texto", "") for x in m.get("respostas", []) or []])
    for ph in re.findall(r"\{[^}]*\}", sem_codigo):
        if ph != "{nome}":
            r.erro(arq, f"{mid}: marcador desconhecido {ph} (só {{nome}})")
    # anexos
    if "anexos" in m:
        if not isinstance(m["anexos"], list) or not m["anexos"]:
            r.erro(arq, f"{mid}: anexos precisa ser uma lista não vazia, ou ficar de fora")
        else:
            for a in m["anexos"]:
                validar_anexo(arq, mid, a, r)
    # pedido
    if "pedido" in m:
        p = m["pedido"]
        if not isinstance(p, str) or not p.strip():
            r.erro(arq, f"{mid}: pedido vazio")
        else:
            if len(p) > MAX_PEDIDO:
                r.erro(arq, f"{mid}: pedido com {len(p)} caracteres (máx. {MAX_PEDIDO}); é uma frase só")
            if FRASE.search(p):
                r.erro(arq, f"{mid}: pedido com mais de uma frase")
            if not p.rstrip().endswith("."):
                r.erro(arq, f"{mid}: pedido precisa terminar em ponto")
    # respostas
    rs = m.get("respostas")
    if rs is not None:
        if not isinstance(rs, list) or not 2 <= len(rs) <= 3:
            r.erro(arq, f"{mid}: respostas precisa ter 2 ou 3 opções")
        else:
            tons = []
            for i, x in enumerate(rs):
                if set(x) != {"id", "texto", "tom"}:
                    r.erro(arq, f"{mid}: resposta {i + 1} com campos {sorted(x)}")
                    continue
                if x["id"] != f"{mid}-r{i + 1}":
                    r.erro(arq, f"{mid}: id de resposta esperado {mid}-r{i + 1}")
                if x["tom"] not in TONS:
                    r.erro(arq, f"{mid}: tom {x['tom']!r} fora de {sorted(TONS)}")
                if not x["texto"].strip() or len(x["texto"]) > MAX_RESPOSTA:
                    r.erro(arq, f"{mid}: resposta {i + 1} vazia ou com mais de {MAX_RESPOSTA} caracteres")
                if re.search(r"\((a|o)\)", x["texto"]):
                    r.erro(arq, f"{mid}: resposta do jogador com marca de gênero '(a)/(o)': {x['texto']!r}")
                tons.append(x["tom"])
            if len(set(tons)) != len(tons):
                r.erro(arq, f"{mid}: tons repetidos nas respostas ({tons}); cada opção muda o tom de um jeito")
    return era


def blob_da_tarefa(t):
    partes = [t.get("nome", ""), t.get("desc", ""), t.get("enunciado", ""), t.get("historia", "")]
    for e in t.get("etapas", []):
        partes += [e.get("titulo", ""), e.get("objetivo", "")] + [x.get("nome", "") for x in e.get("testes", [])]
    return "\n".join(partes).lower()


MAX_REPLICA = 280


def validar_replicas(arq, tid, lista, base, extras, r):
    """`respondeA` é o id de uma resposta do jogador numa mensagem anterior da mesma tarefa.

    Réplica imediata: tipo conversa, chega logo depois que o jogador escolhe a resposta.
    Variante do fechamento: tipo elogio, cobranca ou resposta, chega com o fechamento e só muda o tom.
    Nenhuma das duas pede nada, nem tem respostas, e cada resposta tem no máximo uma de cada.
    """
    posicao = {m.get("id"): i for i, m in enumerate(lista)}
    respostas = {x["id"]: m for m in base for x in (m.get("respostas") or []) if isinstance(x, dict) and "id" in x}
    vistas = set()
    for m in extras:
        mid = m.get("id")
        alvo = m.get("respondeA")
        if alvo not in respostas:
            r.erro(arq, f"{mid}: respondeA {alvo!r} não é resposta de nenhuma mensagem de {tid}")
            continue
        if posicao[mid] < posicao[respostas[alvo]["id"]]:
            r.erro(arq, f"{mid}: a réplica vem antes da mensagem que ela responde")
        for proibido in ("pedido", "respostas", "anexos"):
            if proibido in m:
                r.erro(arq, f"{mid}: réplica não tem '{proibido}'")
        if m.get("etapa") is not None:
            r.erro(arq, f"{mid}: réplica tem etapa null")
        fechamento = m.get("tipo") != "conversa"
        if fechamento and m.get("tipo") not in ("elogio", "cobranca", "resposta"):
            r.erro(arq, f"{mid}: tipo de réplica: conversa (imediata) ou elogio, cobranca, resposta (fechamento)")
        if fechamento and posicao[mid] < posicao[f"{tid}-fim"]:
            r.erro(arq, f"{mid}: a variante do fechamento vem depois do fechamento")
        if not fechamento and posicao[mid] > posicao[f"{tid}-fim"]:
            r.erro(arq, f"{mid}: a réplica imediata vem logo depois da mensagem que ela responde")
        if len(m.get("corpo", "")) > MAX_REPLICA:
            r.erro(arq, f"{mid}: réplica com mais de {MAX_REPLICA} caracteres; é curta")
        if (alvo, fechamento) in vistas:
            r.erro(arq, f"{mid}: já existe {'variante do fechamento' if fechamento else 'réplica'} para {alvo}")
        vistas.add((alvo, fechamento))
    for mid_base in (f"{tid}-demanda",):
        for x in next(m for m in base if m.get("id") == mid_base).get("respostas") or []:
            for fechamento in (False, True):
                if (x["id"], fechamento) not in vistas:
                    r.aviso(arq, f"{x['id']}: sem {'variante do fechamento' if fechamento else 'réplica'} do remetente")


def validar_tarefa(arq, tid, lista, r, tarefas):
    era = ERA_DA_TAREFA[tid.split("-")[0]]
    if not isinstance(lista, list) or not lista:
        return r.erro(arq, "o arquivo precisa ser uma lista de mensagens")
    ids = set()
    for m in lista:
        e = validar_mensagem(arq, tid, m, ids, r)
        if e not in (era, None):
            r.erro(arq, f"{m.get('id')}: remetente de {e} em tarefa de {era}")
    esperados = [f"{tid}-demanda", f"{tid}-e1", f"{tid}-e2", f"{tid}-e3", f"{tid}-fim"]
    # Réplicas do remetente (`respondeA`) ficam fora da estrutura das cinco mensagens e são conferidas à parte.
    extras = [m for m in lista if isinstance(m, dict) and "respondeA" in m]
    base = [m for m in lista if not (isinstance(m, dict) and "respondeA" in m)]
    atuais = [m.get("id") for m in base]
    if atuais != esperados:
        r.erro(arq, f"ordem/ids esperados {esperados}, achei {atuais}")
        return
    validar_replicas(arq, tid, lista, base, extras, r)
    d, e1, e2, e3, fim = base
    if d.get("etapa") is not None or d.get("tipo") not in ("demanda", "urgencia"):
        r.erro(arq, f"{d['id']}: a demanda tem etapa null e tipo demanda ou urgencia")
    if tid.endswith("-5") and d.get("tipo") != "urgencia":
        r.erro(arq, f"{d['id']}: o desafio de fase chega como situação urgente (tipo urgencia)")
    for n, m in enumerate((e1, e2, e3), 1):
        if m.get("etapa") != n:
            r.erro(arq, f"{m['id']}: etapa deveria ser {n}")
        if m.get("tipo") == "demanda":
            r.erro(arq, f"{m['id']}: a mensagem de etapa escala o pedido (conversa, cobranca ou urgencia), não é demanda")
    if fim.get("etapa") is not None or fim.get("tipo") not in ("resposta", "elogio", "cobranca"):
        r.erro(arq, f"{fim['id']}: o fechamento tem etapa null e tipo resposta, elogio ou cobranca")
    if "pedido" in fim:
        r.erro(arq, f"{fim['id']}: o fechamento não pede nada")
    for m in (d, e1, e2, e3):
        if "pedido" not in m:
            r.erro(arq, f"{m['id']}: falta o pedido")
        if not m.get("respostas"):
            r.erro(arq, f"{m['id']}: falta de 2 a 3 respostas do jogador")
    if not fim.get("respostas"):
        r.aviso(arq, f"{fim['id']}: o fechamento ficou sem respostas")
    if len({m.get("canal") for m in base}) < 2:
        r.aviso(arq, "a conversa usa um canal só; varie (memorando + bilhete + telefone etc.)")
    if len({m["de"]["id"] for m in lista}) < 2:
        r.aviso(arq, "a conversa tem um remetente só")
    # âncoras
    t = tarefas.get(tid)
    if t is None:
        return r.erro(arq, f"{tid} não existe em docs/tarefas.v2.json")
    blob = blob_da_tarefa(t)
    for (tt, et), ancoras in A.items():
        if tt != tid:
            continue
        m = d if et is None else base[et]
        pedido = m.get("pedido", "").lower()
        for a in ancoras:
            if a.lower() not in pedido:
                r.erro(arq, f"{m['id']}: o pedido precisa citar '{a}' (enunciado e testes de {tid})")
    for (tt, et), ancoras in A.items():
        if tt == tid:
            for a in ancoras:
                if a.lower() not in blob and a.lower().replace(".", "") not in blob.replace(".", ""):
                    r.aviso(arq, f"âncora '{a}' não aparece nos textos de {tid} em tarefas.v2.json")


def validar_avulso(arq, tarefa_prefixo, lista, r, esperado_era=None):
    if not isinstance(lista, list) or not lista:
        return r.erro(arq, "o arquivo precisa ser uma lista de mensagens")
    ids = set()
    for m in lista:
        tarefa = m.get("tarefa")
        if tarefa not in tarefa_prefixo:
            r.erro(arq, f"{m.get('id')}: tarefa {tarefa!r} fora de {tarefa_prefixo}")
            continue
        validar_mensagem(arq, tarefa, m, ids, r)
        if m.get("etapa") is not None:
            r.erro(arq, f"{m.get('id')}: mensagens avulsas têm etapa null")


def conferir_dialogos(r):
    """Quem aparece em docs/dialogos/ precisa ter o mesmo nome e a mesma cor aqui (exceto o Hello, que muda por época)."""
    oficiais = {}
    for era, lista in ELENCO.items():
        for p in lista:
            oficiais.setdefault(p["id"], []).append(p)
    for f in sorted((RAIZ / "dialogos").glob("*.json")):
        try:
            d = carregar(f)
        except Exception:
            continue
        for p in d.get("personagens", []):
            if p["id"] not in oficiais or p["id"] == "hello":
                continue
            if not any(o["nome"] == p["nome"] or o["nome"].split()[-1] in p["nome"] for o in oficiais[p["id"]]):
                r.erro("dialogos", f"{f.name}: {p['id']} chama-se {p['nome']!r}, o elenco aqui diz {oficiais[p['id']][0]['nome']!r}")
            if DIVERGENCIAS_DE_COR.get((f.name, p["id"]), "").lower() == p["cor"].lower():
                continue
            if not any(o["cor"].lower() == p["cor"].lower() for o in oficiais[p["id"]]):
                r.erro("dialogos", f"{f.name}: cor de {p['id']} difere do elenco ({p['cor']} x {oficiais[p['id']][0]['cor']})")


def conferir_historia(r):
    h = RAIZ / "historia.md"
    if not h.exists():
        return r.erro("historia.md", "arquivo não existe")
    texto = h.read_text(encoding="utf-8")
    for era, lista in ELENCO.items():
        for p in lista:
            if p["id"] in ("alertas", "agente1", "agente3", "agente4"):
                continue
            if p["nome"] not in texto and p["nome"].replace("Profa. ", "") not in texto:
                r.erro("historia.md", f"não cita {p['nome']} ({era})")
    for tid in TAREFAS:
        if f"`{tid}`" not in texto:
            r.erro("historia.md", f"não traz o motivo da tarefa {tid}")


def conferir_tabela_do_servidor(r):
    """CANAIS_DA_ERA de EntregaDeMensagens.php (o servidor marca a época de cada mensagem de ponte pelo canal) tem de ser igual a CANAIS."""
    php = RAIZ.parent / "app" / "Jornada" / "Mensagens" / "EntregaDeMensagens.php"
    if not php.exists():
        r.aviso("EntregaDeMensagens.php", "não achei; tabela de canais do servidor não conferida")
        return
    bloco = re.search(r"CANAIS_DA_ERA\s*=\s*\[(.*?)\n    \];", php.read_text(encoding="utf-8"), re.S)
    if not bloco:
        r.erro("EntregaDeMensagens.php", "não achei CANAIS_DA_ERA")
        return
    servidor = {
        int(ano): set(re.findall(r"'([a-z]+)'", lista))
        for ano, lista in re.findall(r"(\d{4})\s*=>\s*\[(.*?)\]", bloco.group(1))
    }
    if servidor != CANAIS:
        r.erro("EntregaDeMensagens.php", f"CANAIS_DA_ERA difere de CANAIS do validar.py: {servidor} x {CANAIS}")


def main():
    r = Relato()
    tarefas = {}
    tv2 = RAIZ / "tarefas.v2.json"
    if tv2.exists():
        for f in carregar(tv2):
            for t in f["tarefas"]:
                tarefas[t["id"]] = t
    else:
        r.aviso("tarefas.v2.json", "não achei; âncoras não conferidas contra o enunciado")
    n_msgs = 0
    for tid in TAREFAS:
        p = PASTA / f"{tid}.json"
        if not p.exists():
            r.erro(f"{tid}.json", "arquivo não existe")
            continue
        try:
            lista = carregar(p)
        except json.JSONDecodeError as e:
            r.erro(p.name, f"JSON inválido: {e}")
            continue
        n_msgs += len(lista)
        validar_tarefa(p.name, tid, lista, r, tarefas)
    for nome, pref in (("abertura", ("abertura",)), ("pontes", PONTES)):
        p = PASTA / f"{nome}.json"
        if not p.exists():
            r.erro(f"{nome}.json", "arquivo não existe")
            continue
        try:
            lista = carregar(p)
        except json.JSONDecodeError as e:
            r.erro(p.name, f"JSON inválido: {e}")
            continue
        n_msgs += len(lista)
        validar_avulso(p.name, pref, lista, r)
        if nome == "pontes":
            for t in PONTES:
                if not any(m.get("tarefa") == t for m in lista):
                    r.erro(p.name, f"sem mensagens de {t}")
        if nome == "abertura" and not any(m.get("de", {}).get("id") == "aristides" for m in lista):
            r.erro(p.name, "o primeiro dia começa com o memorando do chefe do CPD")
    conferir_dialogos(r)
    conferir_historia(r)
    conferir_tabela_do_servidor(r)
    for a in r.avisos:
        print("aviso:", a)
    for e in r.erros:
        print("ERRO:", e)
    print(f"{len(TAREFAS)} tarefas, {n_msgs} mensagens, {len(r.erros)} erros, {len(r.avisos)} avisos")
    return 1 if r.erros else 0


if __name__ == "__main__":
    sys.exit(main())
