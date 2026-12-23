/* Testes de c-1 (espelham docs/testes/c-1.md). Compilar com -DSOLUCAO='"arquivo.c"' -DATE=n */
#include "jogo.h"
#include SOLUCAO

#define INC(a, x) incluir(&(a), (x))

static int e1_t1(void)
{
    Vetor a = { NULL, 0, 0 };
    int i, xs[5] = { 3, 1, 4, 1, 5 };
    for (i = 0; i < 5; i++) PROVA(INC(a, xs[i]) == 1, "incluir devolveu 0");
    PROVA(a.n == 5 && a.cap == 8, "esperado n=5 cap=8");
    free(a.v);
    return 0;
}
static int e1_t2(void)
{
    Vetor a = { NULL, 0, 0 };
    int i;
    for (i = 1; i <= 100; i++) INC(a, i);
    for (i = 0; i < 100; i++) PROVA(a.v[i] == i + 1, "valor perdido ao crescer");
    PROVA(a.n == 100 && a.cap == 128, "esperado n=100 cap=128");
    free(a.v);
    return 0;
}
static int e1_t3(void)
{
    Vetor a = { NULL, 0, 0 };
    long i, soma = 0;
    for (i = 0; i < 10000; i++) INC(a, (int)i);
    for (i = 0; i < 10000; i++) soma += a.v[i];
    PROVA(a.n == 10000 && a.cap == 16384, "esperado n=10000 cap=16384");
    PROVA(soma == 49995000L, "soma errada");
    free(a.v);
    return 0;
}
#if ATE >= 2
static int e2_t1(void)
{
    Vetor a = { NULL, 0, 0 };
    j_falha_realloc_em = 1;
    PROVA(INC(a, 7) == 0, "devia devolver 0");
    PROVA(a.v == NULL && a.n == 0 && a.cap == 0, "o vetor devia continuar vazio");
    return 0;
}
static int e2_t2(void)
{
    Vetor a = { NULL, 0, 0 };
    int i, *antes;
    for (i = 0; i < 4; i++) INC(a, 10 + i);
    antes = a.v;
    j_falha_realloc_em = j_realloc + 1;
    PROVA(INC(a, 99) == 0, "devia devolver 0");
    PROVA(a.n == 4 && a.cap == 4, "n e cap deviam ficar 4 e 4");
    PROVA(a.v == antes && j_vivos == 1, "o bloco antigo devia continuar vivo e ligado");
    for (i = 0; i < 4; i++) PROVA(a.v[i] == 10 + i, "item perdido");
    free(a.v);
    return 0;
}
static int e2_t3(void)
{
    Vetor a = { NULL, 0, 0 };
    int i;
    for (i = 0; i < 4; i++) INC(a, 10 + i);
    j_falha_realloc_em = j_realloc + 1;
    INC(a, 99);
    j_falha_realloc_em = 0;
    PROVA(INC(a, 55) == 1, "a nova tentativa devia dar certo");
    PROVA(a.n == 5 && a.cap == 8 && a.v[4] == 55, "esperado n=5 cap=8 v[4]=55");
    free(a.v);
    return 0;
}
#endif
#if ATE >= 3
static int e3_t1(void)
{
    Vetor a = { NULL, 0, 0 };
    int i;
    for (i = 0; i < 100000; i++) INC(a, i);
    PROVA(j_realloc <= 18, "realloc demais (soma 1 de cada vez?)");
    free(a.v);
    return 0;
}
static int e3_t2(void)
{
    Vetor a = { NULL, 0, 0 };
    int i;
    for (i = 0; i < 10; i++) INC(a, i);
    liberar(&a);
    PROVA(j_vivos == 0, "ainda há blocos vivos");
    PROVA(a.v == NULL && a.n == 0 && a.cap == 0, "o vetor devia ficar zerado");
    return 0;
}
static int e3_t3(void)
{
    Vetor a = { NULL, 0, 0 };
    int i, x;
    for (i = 0; i < 100; i++) INC(a, i);
    for (i = 99; a.n > 20; i--) {
        PROVA(tirar_ultimo(&a, &x) == 1 && x == i, "tirar_ultimo devolveu o item errado");
    }
    PROVA(a.cap == 64, "esperado cap=64");
    for (i = 0; i < 20; i++) PROVA(a.v[i] == i, "item perdido ao encolher");
    liberar(&a);
    return 0;
}
static int e3_t4(void)
{
    Vetor a;
    a.v = (int *)0x1000; a.n = a.cap = 1 << 30;
    PROVA(INC(a, 1) == 0, "devia recusar");
    PROVA(j_realloc == 0, "não devia chamar realloc");
    return 0;
}
#endif

static const jogo_teste testes[] = {
    { "c-1-e1-t1", 1, e1_t1 }, { "c-1-e1-t2", 1, e1_t2 }, { "c-1-e1-t3", 1, e1_t3 },
#if ATE >= 2
    { "c-1-e2-t1", 2, e2_t1 }, { "c-1-e2-t2", 2, e2_t2 }, { "c-1-e2-t3", 2, e2_t3 },
#endif
#if ATE >= 3
    { "c-1-e3-t1", 3, e3_t1 }, { "c-1-e3-t2", 3, e3_t2 }, { "c-1-e3-t3", 3, e3_t3 }, { "c-1-e3-t4", 3, e3_t4 },
#endif
    { NULL, 0, NULL }
};

int main(void) { return jogo_rodar(testes, ATE) ? 1 : 0; }
