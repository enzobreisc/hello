/* Etapa 2: falta de memória sem perder o que já entrou. */
typedef struct { int *v; int n, cap; } Vetor;

int incluir(Vetor *a, int x)
{
    /* cap: a capacidade que queremos; novo: guarda o resultado do realloc SEM tocar no vetor ainda. */
    int cap, *novo;

    if (a->n == a->cap) {
        /* Calcula a capacidade nova numa variável própria: a->cap só muda se der certo. */
        cap = a->cap ? a->cap * 2 : 2;
        /* O resultado vai para "novo", e não para a->v: se falhar, a->v ainda aponta para o bloco antigo. */
        novo = realloc(a->v, (size_t)cap * sizeof(int));
        /* NULL = não coube. Avisa com 0 e deixa o vetor exatamente como estava. */
        if (novo == NULL) return 0;
        /* Deu certo: agora sim troca o ponteiro e a capacidade. */
        a->v = novo;
        a->cap = cap;
    }
    a->v[a->n++] = x;
    return 1;
}
