/* Etapa 1 · Corrigir limpar().
   Cada nó guarda um nome que veio de OUTRO malloc: são dois blocos por nó (o nó e o nome). Dois erros no código original:
     (1) ele lê p->prox depois de dar free(p), isto é, lê uma casa que já foi devolvida;
     (2) ele nunca libera o nome, e a memória do nome fica sem dono.
   Troque cada ____. */
struct no {
    char *nome;          /* veio de malloc */
    struct no *prox;
};

void limpar(struct no *p)
{
    struct no *prox;

    while (p != NULL) {
        /* Guarde o próximo ANTES de liberar o nó. */
        prox = p->____;
        /* O nome está DENTRO do nó, então libere-o primeiro; depois o nó. */
        free(p->____);
        free(p);
        p = ____;
    }
}
