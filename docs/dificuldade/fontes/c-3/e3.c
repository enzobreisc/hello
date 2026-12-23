/* Etapa 3 · Um milhão de nós e listas com ciclo. */
struct no {
    int val;
    struct no *prox;
};

struct no *inverter(struct no *p)
{
    /* lento anda 1 nó por vez; rapido anda 2. Se houver ciclo, o rápido alcança o lento por trás. */
    struct no *lento = p, *rapido = p, *ant = NULL, *prox;

    /* Primeira passada: SÓ olha, não muda nenhum ponteiro. */
    while (rapido != NULL && rapido->prox != NULL) {
        lento = lento->prox;
        rapido = rapido->prox->prox;
        /* Se os dois chegaram ao mesmo nó, a lista dá voltas: recuse sem ter mexido em nada. */
        if (lento == rapido) return NULL;
    }
    /* Segunda passada: a mesma inversão da etapa 1, com um laço (sem recursão, para a pilha não estourar). */
    while (p != NULL) {
        prox = p->prox;
        p->prox = ant;
        ant = p;
        p = prox;
    }
    return ant;
}
