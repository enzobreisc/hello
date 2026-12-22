/* Etapa 2 · Quando a memória acaba.
   O realloc pode dizer "não consegui" devolvendo NULL. Se isso acontecer, o vetor tem de continuar
   exatamente como estava, com todos os números. Troque cada ____. */
typedef struct { int *v; int n, cap; } Vetor;

int incluir(Vetor *a, int x)
{
    int cap, *novo;                      /* variáveis de rascunho: nada do vetor muda por enquanto */

    if (a->n == a->cap) {
        /* Calcule a capacidade que VOCÊ quer, mas só no rascunho (cap), sem mexer em a->cap. */
        cap = a->cap ? a->cap * 2 : 2;
        /* O resultado do realloc vai para o rascunho "novo", e NÃO para a->v. */
        ____ = realloc(a->v, (size_t)cap * sizeof(int));
        /* Se veio NULL, deu errado: avise com 0 e não toque em mais nada. */
        if (novo == ____) return 0;
        /* Deu certo: agora sim troque o endereço e a capacidade do vetor. */
        a->v = ____;
        a->cap = cap;
    }
    a->v[a->n++] = x;
    return 1;
}
