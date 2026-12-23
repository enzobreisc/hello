/* Etapa 3: poucos realloc, encolher, liberar e recusar tamanhos gigantes. */
typedef struct { int *v; int n, cap; } Vetor;

int incluir(Vetor *a, int x)
{
    int cap, *novo;

    if (a->n == a->cap) {
        /* Conta de segurança: dobrar a capacidade e multiplicar por sizeof(int) tem de caber num int. */
        if (a->cap > INT_MAX / 2 / (int)sizeof(int)) return 0;
        cap = a->cap ? a->cap * 2 : 2;
        /* (size_t) antes da conta: o produto é feito em tamanho de memória, não em int. */
        novo = realloc(a->v, (size_t)cap * sizeof(int));
        if (novo == NULL) return 0;
        a->v = novo;
        a->cap = cap;
    }
    a->v[a->n++] = x;
    return 1;
}

int tirar_ultimo(Vetor *a, int *x)
{
    int *novo;

    /* Vetor vazio: não há o que tirar. */
    if (a->n == 0) return 0;
    /* --a->n diminui o contador primeiro; o último item vai para onde x aponta. */
    *x = a->v[--a->n];
    /* Sobrou no máximo um quarto? Então devolve metade da memória (nunca abaixo de 2). */
    if (a->cap > 2 && a->n <= a->cap / 4) {
        novo = realloc(a->v, (size_t)(a->cap / 2) * sizeof(int));
        /* Encolher é só economia: se falhar, o vetor segue como estava e tudo bem. */
        if (novo != NULL) {
            a->v = novo;
            a->cap /= 2;
        }
    }
    return 1;
}

void liberar(Vetor *a)
{
    /* Devolve o bloco, e zera tudo para ninguém usar o endereço velho. */
    free(a->v);
    a->v = NULL;
    a->n = a->cap = 0;
}
