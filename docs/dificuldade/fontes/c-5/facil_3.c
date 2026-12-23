/* Etapa 3 · Extremos e escala: int no limite, cem mil urnas, separadores variados.
   Três contas ainda podem estourar o int: dobrar a capacidade, subtrair no comparador e somar o par. Troque cada ____. */
typedef struct { int *v; int n, cap; } Vetor;
struct par { int a, b; struct par *prox; };

/* Da tarefa 1: realloc seguro (resultado em outra variável). */
int incluir(Vetor *a, int x)
{
    int cap, *novo;

    if (a->n == a->cap) {
        /* dobrar e multiplicar por sizeof(int) tem de caber num int: senão, recuse sem chamar o realloc */
        if (a->cap > INT_MAX / 2 / (int)sizeof(int)) return ____;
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
        x = strtol(p, &fim, 10);
        /* fim == p: nem começou um número. *fim sem espaço: sobrou lixo grudado ("7x"). */
        if (fim == p || (*fim && !isspace((unsigned char)*fim))
            || x < INT_MIN || x > INT_MAX || !incluir(a, (int)x)) {
            liberar(a);
            return -1;
        }
        p = fim;
    }
    return a->n;
}

/* Subtrair dois int pode estourar (2147483647 - (-1)). Comparar nunca estoura: (a > b) vale 1 ou 0. */
int comparar(const void *x, const void *y)
{
    int a = *(const int *)x, b = *(const int *)y;
    return (a > b) - (____);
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
        long long soma = (____)o->v[l] + o->v[r];   /* a soma de dois int cabe em 64 bits */
        if (soma < alvo) l++;
        else if (soma > alvo) r--;
        else {
            novo = malloc(sizeof *novo);
            if (novo == NULL) {              /* faltou memória no meio da construção */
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
            do l++; while (l < r && o->v[l] == o->v[l - 1]);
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
        printf("sem memoria\n");
        liberar(&urnas);
        return;
    }
    pares = inverter(pares);
    for (q = pares; q != NULL; q = q->prox)
        printf("%d + %d\n", q->a, q->b);
    liberar_pares(pares);
    liberar(&urnas);
}
