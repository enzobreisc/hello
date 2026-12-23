/* Testes de c-2 (espelham docs/testes/c-2.md). Compilar com -DSOLUCAO='"arquivo.c"' -DATE=n.
 * Não verificável aqui: a contagem de leituras de v[] (e3-t2); o tempo (< 1 s) é medido no lugar. */
#include "jogo.h"
#include SOLUCAO

static int rodar(const int *src, int n, int alvo, const char *esperado, const char *msg)
{
    int *v = jogo_vetor_vigiado(src, n);
    jogo_zerar_saida();
    j_vigiando = 1;
    if (setjmp(j_salto) != 0) { j_vigiando = 0; sprintf(j_msg, "leu fora de v[0..n-1] (%s)", msg); return 1; }
    pares(v, n, alvo);
    j_vigiando = 0;
    if (strcmp(j_saida, esperado) != 0) { sprintf(j_msg, "%s: saída '%.60s'", msg, j_saida); return 1; }
    return 0;
}

static int e1_t1(void) { int v[] = { 1, 1, 3, 5, 5, 7, 9 }; return rodar(v, 7, 10, "1 + 9\n3 + 7\n5 + 5\n", "lista de exemplo"); }
static int e1_t2(void) { int v[] = { 1, 1, 9, 9, 9 }; return rodar(v, 5, 10, "1 + 9\n", "repetidos"); }
static int e1_t3(void) { int v[] = { 1, 2, 3 }; return rodar(v, 3, 10, "", "sem par"); }
#if ATE >= 2
static int e2_t1(void) { int v[] = { 5 }; return rodar(v, 0, 10, "", "vazia") || rodar(v, 1, 10, "", "um item"); }
static int e2_t2(void) { int v[] = { 5, 5, 5, 5, 5 }; return rodar(v, 5, 10, "5 + 5\n", "todos iguais"); }
static int e2_t3(void) { int v[] = { -3, 0, 0, 3, 10, 13 }; return rodar(v, 6, 10, "-3 + 13\n0 + 10\n", "negativos"); }
#endif
#if ATE >= 3
static int e3_t1(void) { int v[2]; v[0] = 1; v[1] = INT_MAX; return rodar(v, 2, INT_MIN, "", "soma que dá a volta"); }
static int grande(void)
{
    static int src[100000];
    int i, r;
    static char buf[1 << 20];
    size_t k = 0;
    clock_t t0 = clock();
    for (i = 0; i < 100000; i++) src[i] = i;
    for (i = 0; i < 50000; i++) k += (size_t)sprintf(buf + k, "%d + %d\n", i, 99999 - i);
    r = rodar(src, 100000, 99999, buf, "cem mil itens");
    if (r == 0 && (double)(clock() - t0) / CLOCKS_PER_SEC > 1.0) { sprintf(j_msg, "passou de 1 s"); return 1; }
    return r;
}
static int e3_t2(void) { return grande(); }
static int e3_t3(void) { return grande(); }
#endif

static const jogo_teste testes[] = {
    { "c-2-e1-t1", 1, e1_t1 }, { "c-2-e1-t2", 1, e1_t2 }, { "c-2-e1-t3", 1, e1_t3 },
#if ATE >= 2
    { "c-2-e2-t1", 2, e2_t1 }, { "c-2-e2-t2", 2, e2_t2 }, { "c-2-e2-t3", 2, e2_t3 },
#endif
#if ATE >= 3
    { "c-2-e3-t1", 3, e3_t1 }, { "c-2-e3-t2", 3, e3_t2 }, { "c-2-e3-t3", 3, e3_t3 },
#endif
    { NULL, 0, NULL }
};
int main(void) { return jogo_rodar(testes, ATE) ? 1 : 0; }
