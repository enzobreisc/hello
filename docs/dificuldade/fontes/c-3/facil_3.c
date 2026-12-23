/* Etapa 3 · Um milhão de nós e ciclos.
   Se a lista tiver um ciclo (um nó que volta para um anterior), o laço da etapa 1 vira para sempre
   e embaralha os ponteiros. Descubra o ciclo ANTES de mexer em qualquer seta:
   um dedo lento anda 1 nó, um dedo rápido anda 2. Se existe ciclo, o rápido alcança o lento. */
struct no {
    int val;
    struct no *prox;
};

struct no *inverter(struct no *p)
{
    struct no *lento = p, *rapido = p, *ant = NULL, *prox;

    /* 1) Só olhando: o rápido precisa ter dois nós à frente para dar o seu passo duplo. */
    while (rapido != NULL && rapido->____ != NULL) {
        lento = lento->prox;
        rapido = rapido->prox->____;
        /* 2) Se os dois dedos pararam no mesmo nó, há ciclo: recuse sem ter mexido em nada. */
        if (lento == rapido) return ____;
    }
    /* 3) A inversão de sempre (com laço: recursão estouraria a pilha com um milhão de nós). */
    while (p != NULL) {
        prox = p->prox;
        p->prox = ant;
        ant = p;
        p = prox;
    }
    return ant;
}
