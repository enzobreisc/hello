/* Etapa 2 · Listas pequenas.
   Pense em três casos: lista vazia (p é NULL), um nó só, e dois nós. O seu laço já devia cobri-los.
   Confira cada um e troque os ____ (o que cada devolução precisa ser). */
struct no {
    int val;
    struct no *prox;
};

struct no *inverter(struct no *p)
{
    struct no *ant = NULL, *prox;

    while (p != NULL) {
        prox = p->prox;
        p->prox = ant;
        ant = p;
        p = prox;
    }
    /* Vazia: o laço nem começa. O que "ant" vale ainda? Devolva-o. */
    return ____;
}
/* Para pensar: com 1 -> 2, depois do laço o nó 1 aponta para ____ e o nó 2 aponta para o nó 1. */
