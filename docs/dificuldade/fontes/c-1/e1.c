/* Etapa 1: crescer sem perder nada. */

/* Um Vetor guarda: v (o bloco de memória), n (quantos itens há) e cap (quantos cabem). */
typedef struct { int *v; int n, cap; } Vetor;

int incluir(Vetor *a, int x)
{
    /* Cheio? Então o bloco precisa crescer antes de guardar o novo número. */
    if (a->n == a->cap) {
        /* Primeiro bloco: 2 lugares. Depois, sempre o dobro (2, 4, 8, 16...). */
        a->cap = a->cap ? a->cap * 2 : 2;
        /* realloc devolve o bloco maior, com os números antigos copiados. Guardamos o endereço novo em a->v. */
        a->v = realloc(a->v, a->cap * sizeof(int));
    }
    /* Põe o número na primeira posição livre e já conta mais um item. */
    a->v[a->n++] = x;
    /* Devolve 1: deu certo. */
    return 1;
}
