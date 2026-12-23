/* Etapa 3 · Limpar duas vezes e remover um nó. */
struct no {
    char *nome;          /* veio de malloc */
    struct no *prox;
};

void limpar(struct no *p)
{
    struct no *prox;

    while (p != NULL) {
        prox = p->prox;
        free(p->nome);
        free(p);
        p = prox;
    }
}

/* Recebe o ENDEREÇO da cabeça (struct no **) para poder trocá-la por NULL. */
void limpar_seguro(struct no **cab)
{
    limpar(*cab);
    /* Depois do free o endereço velho não vale mais: zere-o. Uma segunda chamada vê NULL e não faz nada. */
    *cab = NULL;
}

int remover(struct no **cab, const char *nome)
{
    struct no *p, *ant = NULL;     /* ant: o nó anterior ao que estamos olhando */

    for (p = *cab; p != NULL; ant = p, p = p->prox) {
        /* Um nome pode ser NULL: só compare se existir. */
        if (p->nome != NULL && strcmp(p->nome, nome) == 0) {
            /* Religue ANTES de liberar: o anterior (ou a cabeça) passa a apontar para o seguinte. */
            if (ant == NULL) *cab = p->prox;
            else ant->prox = p->prox;
            free(p->nome);
            free(p);
            return 1;     /* tirou o primeiro com esse nome */
        }
    }
    return 0;             /* não achou; nada foi alterado */
}
