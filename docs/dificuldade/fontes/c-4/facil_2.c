/* Etapa 2 · Casos fora do comum.
   Sua limpar() já devia aguentar: lista vazia, um nome NULL no meio, e cem mil nós. Confira cada caso
   e complete só o que faltar. */
struct no {
    char *nome;          /* veio de malloc */
    struct no *prox;
};

void limpar(struct no *p)
{
    struct no *prox;

    while (p != ____) {              /* lista vazia: p já é NULL, e o laço nem começa */
        prox = p->prox;
        /* free(NULL) é permitido e não faz nada, então um nome NULL não precisa de if. */
        free(p->nome);
        free(p);
        p = prox;
    }
}
/* Pergunta para pensar: por que um laço funciona com cem mil nós, e uma função recursiva poderia estourar a pilha? */
