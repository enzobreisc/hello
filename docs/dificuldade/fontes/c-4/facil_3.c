/* Etapa 3 · limpar_seguro e remover.
   limpar_seguro(&cab) recebe o ENDEREÇO da variável que guarda a cabeça (struct no **), para poder zerá-la.
   remover(&cab, nome) tira o primeiro nó com aquele nome, religando a lista. Troque cada ____. */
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

void limpar_seguro(struct no **cab)
{
    limpar(*cab);                    /* *cab é a cabeça de verdade */
    *cab = ____;                     /* depois do free, o endereço velho não vale: zere */
}

int remover(struct no **cab, const char *nome)
{
    struct no *p, *ant = NULL;       /* ant: o nó de trás */

    for (p = *cab; p != NULL; ant = p, p = p->prox) {
        /* nome pode ser NULL: só compare se existir. strcmp devolve 0 quando os textos são iguais. */
        if (p->nome != NULL && strcmp(p->nome, nome) == ____) {
            /* Religue ANTES de liberar. Sem anterior, o removido era a cabeça. */
            if (ant == NULL) *cab = p->prox;
            else ant->prox = ____;
            free(p->nome);
            free(p);
            return 1;
        }
    }
    return ____;                     /* não achou */
}
