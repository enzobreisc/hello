/* Etapa 1 · Inverter só trocando ponteiros. */

/* Cada nó guarda um valor e o endereço do próximo nó (NULL no último). */
struct no {
    int val;
    struct no *prox;
};

struct no *inverter(struct no *p)
{
    /* ant: o nó que já foi virado (começa sem nenhum); prox: guarda o resto da lista. */
    struct no *ant = NULL, *prox;

    while (p != NULL) {
        /* 1) Guarde o próximo nó ANTES de mexer: depois da próxima linha, p->prox já não aponta para ele. */
        prox = p->prox;
        /* 2) Vire a seta: p passa a apontar para o nó anterior. */
        p->prox = ant;
        /* 3) Ande: o nó virado vira o "anterior" e o dedo p vai para o próximo guardado. */
        ant = p;
        p = prox;
    }
    /* Quando p acaba, ant é o último nó visitado: a nova cabeça da lista. */
    return ant;
}
