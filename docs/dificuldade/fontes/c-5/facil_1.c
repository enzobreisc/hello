/* Etapa 1 · Juntar as quatro peças (incluir, achar_pares, inverter, liberar) e apurar sem vazar memória.
   Quase tudo já está aqui, com os defeitos do original resolvidos de um jeito simples; troque cada ____ pelo que falta.
   Dica de ordem: ler os números -> ordenar -> achar os pares -> inverter -> imprimir -> liberar tudo. */
typedef struct { int *v; int n, cap; } Vetor;
struct par { int a, b; struct par *prox; };

/* Peça da tarefa 1: acrescenta x e dobra a capacidade quando enche. */
int incluir(Vetor *a, int x)
{
    if (a->n == a->cap) {
        a->cap = a->cap ? a->cap * 2 : 2;
        a->v = realloc(a->v, a->cap * sizeof(int));
    }
    a->v[a->n++] = x;
    return 1;
}

/* Agora de verdade: devolve o bloco e zera o vetor. (O original só zerava os contadores e vazava.) */
void liberar(Vetor *a)
{
    ____(a->v);
    a->v = NULL;
    a->n = a->cap = 0;
}

/* Lê números separados por espaço, tabulação ou quebra de linha, e devolve quantos leu. */
int ler_urnas(const char *texto, Vetor *a)
{
    const char *p = texto;

    while (*p) {
        incluir(a, atoi(p));
        /* anda até o fim do número... */
        while (*p && !isspace((unsigned char)*p)) p++;
        /* ...e pula os espaços até o próximo */
        while (*p && isspace((unsigned char)*p)) p++;
    }
    return a->n;
}

/* Comparador do qsort: negativo se x vem antes de y, zero se igual, positivo se depois. */
int comparar(const void *x, const void *y)
{
    return *(const int *)x - *(const int *)y;
}

/* Tarefa 2: dois dedos. Monta uma lista ligada de pares, acrescentando no FIM (por isso sai em ordem crescente de a). */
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
            novo->a = o->v[l]; novo->b = o->v[r];
            novo->prox = NULL;
            /* primeiro par: vira a cabeça; os outros são engatados depois do último */
            if (ultimo == NULL) lista = novo;
            else ultimo->prox = novo;
            ultimo = novo;
            l++; r--;
        }
    }
    return lista;
}

/* Tarefa 3: inverte só trocando setas, agora guardando o próximo antes de virar. */
struct par *inverter(struct par *p)
{
    struct par *ant = NULL, *prox;

    while (p != NULL) {
        prox = p->____;
        p->prox = ant;
        ant = p;
        p = prox;
    }
    return ant;
}

/* Tarefa 4: guarda o próximo antes de liberar cada par. */
void liberar_pares(struct par *p)
{
    struct par *prox;

    while (p != NULL) {
        prox = p->prox;
        ____(p);
        p = prox;
    }
}

void apurar(const char *texto, int alvo)
{
    Vetor urnas = { NULL, 0, 0 };
    struct par *pares, *q;
    int erro = 0;

    ler_urnas(texto, &urnas);
    qsort(urnas.v, urnas.n, sizeof(int), comparar);
    pares = achar_pares(&urnas, alvo, &erro);
    /* A lista saiu em ordem crescente; a apuração imprime do maior para o menor. */
    pares = ____(pares);
    for (q = pares; q != NULL; q = q->prox)
        printf("%d + %d\n", q->a, q->b);
    /* Nenhum bloco vivo no fim: os pares e o vetor voltam para o computador. */
    liberar_pares(pares);
    liberar(&____);
}
