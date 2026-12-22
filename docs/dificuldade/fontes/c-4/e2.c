/* Etapa 2 · Listas fora do comum: vazia, nome NULL e cem mil nós. */
struct no {
    char *nome;          /* veio de malloc */
    struct no *prox;
};

void limpar(struct no *p)
{
    struct no *prox;

    /* Lista vazia: p é NULL e o laço nem começa (0 free). */
    while (p != NULL) {
        prox = p->prox;
        /* free(NULL) é permitido e não faz nada: um nome NULL não precisa de if. Mas nunca "olhe dentro" dele. */
        free(p->nome);
        free(p);
        /* Um laço (e não recursão) gasta pilha constante: cem mil nós passam sem problema. */
        p = prox;
    }
}
