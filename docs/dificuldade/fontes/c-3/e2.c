/* Etapa 2 · Listas pequenas: vazia, um nó, dois nós. */
struct no {
    int val;
    struct no *prox;
};

struct no *inverter(struct no *p)
{
    struct no *ant = NULL, *prox;

    /* Lista vazia (p == NULL): o laço nem começa, e devolvemos ant, que ainda é NULL. */
    while (p != NULL) {
        prox = p->prox;
        /* Um nó só: prox é NULL, p->prox vira ant (NULL) e ele continua apontando para o nada. */
        p->prox = ant;
        ant = p;
        p = prox;
    }
    /* Dois nós: 1->2 vira 2->1, e o 1 termina apontando para NULL. */
    return ant;
}
