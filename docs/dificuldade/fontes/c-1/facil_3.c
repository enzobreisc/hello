/* Etapa 3 · Escala e limites.
   Agora faltam três coisas: (a) recusar tamanhos que estourariam a conta do int,
   (b) tirar_ultimo, que devolve memória quando sobra pouco, e (c) liberar. Troque cada ____. */
typedef struct { int *v; int n, cap; } Vetor;

int incluir(Vetor *a, int x)
{
    int cap, *novo;

    if (a->n == a->cap) {
        /* (a) Dobrar e multiplicar por sizeof(int) tem de caber num int. Maior que isto, recuse: */
        if (a->cap > INT_MAX / 2 / (int)sizeof(int)) return ____;
        cap = a->cap ? a->cap * 2 : 2;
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

    /* (b) Vazio: não há o que tirar. */
    if (a->n == 0) return 0;
    /* Diminua n e entregue o item que estava na última posição, no lugar onde x aponta. */
    *x = a->v[____ a->n];
    /* Sobrou no máximo 1/4 da capacidade (e a capacidade é maior que 2)? Devolva metade da memória. */
    if (a->cap > 2 && a->n <= a->cap / ____) {
        novo = realloc(a->v, (size_t)(a->cap / 2) * sizeof(int));
        if (novo != NULL) {          /* encolher é só economia: se falhar, tudo bem */
            a->v = novo;
            a->cap /= 2;
        }
    }
    return 1;
}

void liberar(Vetor *a)
{
    /* (c) Devolva o bloco e zere tudo, para ninguém usar um endereço que já não vale. */
    ____(a->v);
    a->v = NULL;
    a->n = a->cap = 0;
}
