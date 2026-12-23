/* Etapa 1 · Inverter a lista só trocando setas.
   Cada nó tem um valor e uma seta (prox) para o próximo. Para inverter, vire cada seta para trás.
   Cuidado: se virar a seta antes de guardar para onde ela apontava, o resto da lista se perde.
   Troque cada ____. */
struct no {
    int val;
    struct no *prox;
};

struct no *inverter(struct no *p)
{
    struct no *ant = NULL, *prox;     /* ant: o nó já virado; prox: o resto da lista, guardado */

    while (p != NULL) {
        /* 1) Guarde o próximo ANTES de mexer na seta. */
        prox = p->____;
        /* 2) Vire a seta: p aponta para o nó anterior. */
        p->prox = ____;
        /* 3) Ande: p vira o anterior, e o dedo p vai para o nó que você guardou. */
        ant = p;
        p = ____;
    }
    return ant;                       /* o último nó visitado é a nova cabeça */
}
