/* Etapa 1 · Um vetor que cresce.
   Pense numa caixa de ovos que aumenta sozinha:
     v   = onde a caixa está na memória (um ponteiro: o "endereço" dela)
     n   = quantos ovos já estão dentro
     cap = quantos ovos cabem (a capacidade)
   Troque cada ____ pelo que falta. */
typedef struct { int *v; int n, cap; } Vetor;

int incluir(Vetor *a, int x)
{
    /* 1) A caixa encheu? Isso acontece quando n chega em cap. */
    if (a->n ____ a->cap) {
        /* 2) Capacidade nova: começa com 2; depois, sempre o DOBRO da atual. */
        a->cap = a->cap ? ____ : 2;
        /* 3) Peça ao realloc uma caixa maior. Cabem cap números, e cada int ocupa sizeof(int) bytes. */
        a->v = realloc(a->v, ____ * sizeof(int));
    }
    /* 4) Guarde x na primeira posição livre (a posição de número n)... */
    a->v[____] = x;
    /* 5) ...e conte mais um ovo. */
    a->n = a->n + 1;
    return 1;
}
