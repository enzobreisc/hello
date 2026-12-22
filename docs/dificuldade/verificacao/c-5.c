/* Testes de c-5 (espelham docs/testes/c-5.md). */
#include "jogo.h"
#include SOLUCAO

static int saida_igual(const char *esp, const char *msg)
{
    if (strcmp(j_saida, esp) != 0) { sprintf(j_msg, "%s: saída '%.70s'", msg, j_saida); return 1; }
    return 0;
}

static int e1_t1(void)
{
    apurar("5 9 1 7 3 5 1", 10);
    return saida_igual("5 + 5\n3 + 7\n1 + 9\n", "apuração de exemplo");
}
static int e1_t2(void)
{
    Vetor v = { NULL, 0, 0 };
    int r = ler_urnas("5 9 1 7 3 5 1", &v);
    int esp[7] = { 5, 9, 1, 7, 3, 5, 1 }, i;
    PROVA(r == 7 && v.n == 7, "devia devolver 7");
    for (i = 0; i < 7; i++) PROVA(v.v[i] == esp[i], "valor errado");
    liberar(&v);
    return 0;
}
static int e1_t3(void)
{
    apurar("5 9 1 7 3 5 1", 10);
    PROVA(j_vivos == 0, "ficaram blocos vivos");
    return 0;
}
#if ATE >= 2
static int e2_t1(void)
{
    apurar("", 10);
    PROVA(j_saida_n == 0 && j_vivos == 0, "texto vazio: sem saída e sem blocos vivos");
    return 0;
}
static int e2_t2(void)
{
    Vetor v = { NULL, 0, 0 };
    int r = ler_urnas("7 x 3", &v);
    PROVA(r == -1 && v.v == NULL && j_vivos == 0, "ler_urnas devia devolver -1 e liberar o vetor");
    jogo_zerar_saida();
    apurar("7 x 3", 10);
    PROVA(strcmp(j_saida, "urna invalida\n") == 0 && j_vivos == 0, "apurar devia imprimir 'urna invalida'");
    return 0;
}
static int e2_t3(void)
{
    j_falha_malloc_em = 2;
    apurar("1 9 3 7 5 5", 10);
    PROVA(strcmp(j_saida, "sem memoria\n") == 0, "devia imprimir 'sem memoria'");
    PROVA(j_vivos == 0, "ficaram blocos vivos (o nó já criado?)");
    return 0;
}
static int e2_t4(void)
{
    apurar("5 5 5 5", 10);
    return saida_igual("5 + 5\n", "repetidos");
}
#endif
#if ATE >= 3
static int e3_t1(void)
{
    apurar("2147483647 -2147483648 0 -1", -1);
    return saida_igual("-1 + 0\n-2147483648 + 2147483647\n", "valores extremos");
}
static char texto[1 << 20], esperado[1 << 20];
static int e3_t2(void)
{
    int i;
    size_t k = 0, e = 0;
    clock_t t0 = clock();
    /* 100.000 números embaralhados de 0..99999 (passo coprimo com 100000): pares (i, 99999-i) */
    for (i = 0; i < 100000; i++) k += (size_t)sprintf(texto + k, "%d ", (int)(((long)i * 7919L) % 100000L));
    for (i = 49999; i >= 0; i--) e += (size_t)sprintf(esperado + e, "%d + %d\n", i, 99999 - i);
    apurar(texto, 99999);
    PROVA(strcmp(j_saida, esperado) == 0, "saída diferente do gabarito");
    PROVA(j_vivos == 0, "blocos vivos");
    PROVA((double)(clock() - t0) / CLOCKS_PER_SEC < 1.0, "passou de 1 s");
    return 0;
}
static int e3_t3(void)
{
    int i;
    size_t k = 0, e = 0;
    static const char *sep[3] = { " ", "\t", "\n" };
    for (i = 0; i < 10000; i++) k += (size_t)sprintf(texto + k, "%d%s", (int)(((long)i * 37L) % 10000L), sep[i % 3]);
    for (i = 4999; i >= 0; i--) e += (size_t)sprintf(esperado + e, "%d + %d\n", i, 9999 - i);
    apurar(texto, 9999);
    PROVA(strcmp(j_saida, esperado) == 0, "separadores variados");
    PROVA(j_vivos == 0, "blocos vivos");
    return 0;
}
#endif

static const jogo_teste testes[] = {
    { "c-5-e1-t1", 1, e1_t1 }, { "c-5-e1-t2", 1, e1_t2 }, { "c-5-e1-t3", 1, e1_t3 },
#if ATE >= 2
    { "c-5-e2-t1", 2, e2_t1 }, { "c-5-e2-t2", 2, e2_t2 }, { "c-5-e2-t3", 2, e2_t3 }, { "c-5-e2-t4", 2, e2_t4 },
#endif
#if ATE >= 3
    { "c-5-e3-t1", 3, e3_t1 }, { "c-5-e3-t2", 3, e3_t2 }, { "c-5-e3-t3", 3, e3_t3 },
#endif
    { NULL, 0, NULL }
};
int main(void) { return jogo_rodar(testes, ATE) ? 1 : 0; }
