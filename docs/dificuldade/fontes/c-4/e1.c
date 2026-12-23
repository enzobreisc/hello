/* Etapa 1 · Os dois erros de limpar. */
struct no {
    char *nome;          /* veio de malloc */
    struct no *prox;
};

void limpar(struct no *p)
{
    struct no *prox;     /* guarda o próximo nó antes de liberar o atual */

    while (p != NULL) {
        /* Erro 1 (leitura depois do free): o endereço do próximo precisa ser lido ANTES do free(p). */
        prox = p->prox;
        /* Erro 2 (memória sem dono): o nome é outro bloco, e vai embora antes do nó que o guardava. */
        free(p->nome);
        free(p);
        p = prox;
    }
}
