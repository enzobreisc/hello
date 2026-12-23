/* Etapa 2 · Entradas ruins, falta de memória e valores repetidos.
   Agora a leitura confere o que lê (strtol), o malloc pode falhar, e 5 5 5 5 só vale uma vez. Troque cada ____. */
typedef struct { int *v; int n, cap; } Vetor;
struct par { int a, b; struct par *prox; };

/* Da tarefa 1: realloc seguro (resultado em outra variável). */
int incluir(Vetor *a, int x)
{
    int cap, *novo;

    if (a->n == a->cap) {
        cap = a->cap ? a->cap * 2 : 2;
        novo = realloc(a->v, (size_t)cap * sizeof(int));
        if (novo == NULL) return 0;       /* falta de memória: o vetor continua como estava */
        a->v = novo;
        a->cap = cap;
    }
    a->v[a->n++] = x;
    return 1;
}

void liberar(Vetor *a)
{
    free(a->v);
    a->v = NULL;
    a->n = a->cap = 0;
}

/* Agora com validação: devolve quantos leu, ou -1 (com o vetor liberado) se algo der errado. */
int ler_urnas(const char *texto, Vetor *a)
{
    const char *p = texto;
    char *fim;
    long x;

    for (;;) {
        while (*p && isspace((unsigned char)*p)) p++;    /* pula qualquer espaço em branco */
        if (*p == '\0') break;                           /* acabou o texto */
        /* strtol lê um número e põe em "fim" o ponto onde parou de entender. */
        x = strtol(p, &fim, ____);          /* 10 = números comuns (base decimal) */
        /* fim == p: nem começou um número. *fim sem espaço: sobrou lixo grudado ("7x"). */
        if (fim == ____ || (*fim && !isspace((unsigned char)*fim))
            || x < INT_MIN || x > INT_MAX || !incluir(a, (int)x)) {
            liberar(a);
            return -1;
        }
        p = fim;
    }
    return a->n;
}

int comparar(const void *x, const void *y)
{
    return *(const int *)x - *(const int *)y;
}

void liberar_pares(struct par *p)
{
    struct par *prox;

    while (p != NULL) {
        prox = p->prox;
        free(p);
        p = prox;
    }
}

/* Agora confere o malloc, pula repetidos e, se faltar memória, desfaz o que já fez. */
struct par *achar_pares(const Vetor *o, int alvo, int *erro)
{
    struct par *lista = NULL, *ultimo = NULL, *novo;
    int l = 0, r = o->n - 1;

    *erro = 0;
    while (l < r) {
        int soma = o->v[l] + o->v[r];
        if (soma < alvo) l++;
        else if (soma > alvo) r--;
        else {
            novo = malloc(sizeof *novo);
            if (novo == ____) {              /* faltou memória no meio da construção */
                liberar_pares(lista);        /* desfaz os nós já criados */
                *erro = 1;
                return NULL;
            }
            novo->a = o->v[l]; novo->b = o->v[r];
            novo->prox = NULL;
            if (ultimo == NULL) lista = novo;
            else ultimo->prox = novo;
            ultimo = novo;
            /* pula os valores repetidos, sem sair da lista */
            do l++; while (l < r && o->v[l] == o->v[l - ____]);
            do r--; while (l < r && o->v[r] == o->v[r + 1]);
        }
    }
    return lista;
}

struct par *inverter(struct par *p)
{
    struct par *ant = NULL, *prox;

    while (p != NULL) {
        prox = p->prox;
        p->prox = ant;
        ant = p;
        p = prox;
    }
    return ant;
}

void apurar(const char *texto, int alvo)
{
    Vetor urnas = { NULL, 0, 0 };
    struct par *pares, *q;
    int n, erro;

    n = ler_urnas(texto, &urnas);
    if (n < 0) {                             /* lixo no texto: a leitura já liberou o vetor */
        printf("urna invalida\n");
        return;
    }
    qsort(urnas.v, urnas.n, sizeof(int), comparar);
    pares = achar_pares(&urnas, alvo, &erro);
    if (erro) {                              /* achar_pares já liberou os pares */
        printf("____\n");
        liberar(&urnas);
        return;
    }
    pares = inverter(pares);
    for (q = pares; q != NULL; q = q->prox)
        printf("%d + %d\n", q->a, q->b);
    liberar_pares(pares);
    liberar(&urnas);
}
