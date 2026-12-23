/* Testes de c-4 (espelham docs/testes/c-4.md). */
#include "jogo.h"
#include SOLUCAO

static struct no *novo_no(const char *nome)
{
    struct no *n = (struct no *)malloc(sizeof *n);
    n->nome = NULL;
    if (nome != NULL) { n->nome = (char *)malloc(strlen(nome) + 1); strcpy(n->nome, nome); }
    n->prox = NULL;
    return n;
}
static struct no *lista(const char **nomes, int n)
{
    struct no *cab = NULL, *ult = NULL, *x;
    int i;
    for (i = 0; i < n; i++) {
        x = novo_no(nomes[i]);
        if (cab == NULL) cab = x; else ult->prox = x;
        ult = x;
    }
    return cab;
}
static int nomes_em(struct no *p, const char *esperado)
{
    char buf[64]; buf[0] = '\0';
    for (; p != NULL; p = p->prox) { strcat(buf, p->nome ? p->nome : "?"); }
    return strcmp(buf, esperado) == 0;
}

static int e1_t1(void)
{
    const char *n[] = { "a", "b", "c" };
    struct no *cab = lista(n, 3), *x = cab->prox;
    limpar(cab);
    /* o bloco liberado é enchido com 0xDD: ler o prox depois do free devolve esse endereço falso */
    PROVA(j_lido_depois_free == 0, "leu memória depois do free");
    PROVA(j_free_duplo == 0 && j_free_invalido == 0, "free inválido");
    (void)x;
    return 0;
}
static int e1_t2(void)
{
    const char *n[] = { "a", "b", "c" };
    limpar(lista(n, 3));
    PROVA(j_vivos == 0, "ficaram blocos vivos (nomes?)");
    return 0;
}
static int e1_t3(void)
{
    const char *n[] = { "a", "b", "c" };
    limpar(lista(n, 3));
    PROVA(j_free == 6 && j_free_duplo == 0, "esperado exatamente 6 free");
    return 0;
}
#if ATE >= 2
static int e2_t1(void) { limpar(NULL); PROVA(j_free == 0, "nenhum free esperado"); return 0; }
static int e2_t2(void)
{
    const char *n[] = { "a", NULL, "c" };
    limpar(lista(n, 3));
    PROVA(j_vivos == 0 && j_free_duplo == 0 && j_free_invalido == 0, "nome NULL mal tratado");
    return 0;
}
static int e2_t3(void)
{
    struct no *cab = NULL, *x;
    int i;
    clock_t t0 = clock();
    for (i = 0; i < 100000; i++) { x = novo_no("nome"); x->prox = cab; cab = x; }
    limpar(cab);
    PROVA(j_vivos == 0, "blocos vivos");
    PROVA((double)(clock() - t0) / CLOCKS_PER_SEC < 1.0, "passou de 1 s");
    return 0;
}
#endif
#if ATE >= 3
static int e3_t1(void)
{
    const char *n[] = { "a", "b", "c" };
    struct no *cab = lista(n, 3);
    limpar_seguro(&cab);
    PROVA(cab == NULL, "a cabeça devia ser NULL");
    limpar_seguro(&cab);
    PROVA(j_free == 6 && j_free_duplo == 0 && j_vivos == 0, "esperado 6 free, nenhum duplicado");
    return 0;
}
static int e3_t2(void)
{
    const char *n[] = { "a", "b", "c" };
    struct no *cab = lista(n, 3);
    PROVA(remover(&cab, "b") == 1 && nomes_em(cab, "ac"), "remover o do meio");
    PROVA(remover(&cab, "a") == 1 && nomes_em(cab, "c"), "remover o do começo");
    PROVA(remover(&cab, "c") == 1 && cab == NULL, "remover o último");
    PROVA(j_vivos == 0 && j_free_duplo == 0, "vazamento ou free duplicado");
    return 0;
}
static int e3_t3(void)
{
    const char *n[] = { "a", "b" };
    struct no *cab = lista(n, 2);
    long antes = j_free;
    PROVA(remover(&cab, "zz") == 0, "devia devolver 0");
    PROVA(nomes_em(cab, "ab") && j_free == antes, "a lista devia ficar intacta");
    limpar_seguro(&cab);
    return 0;
}
#endif

static const jogo_teste testes[] = {
    { "c-4-e1-t1", 1, e1_t1 }, { "c-4-e1-t2", 1, e1_t2 }, { "c-4-e1-t3", 1, e1_t3 },
#if ATE >= 2
    { "c-4-e2-t1", 2, e2_t1 }, { "c-4-e2-t2", 2, e2_t2 }, { "c-4-e2-t3", 2, e2_t3 },
#endif
#if ATE >= 3
    { "c-4-e3-t1", 3, e3_t1 }, { "c-4-e3-t2", 3, e3_t2 }, { "c-4-e3-t3", 3, e3_t3 },
#endif
    { NULL, 0, NULL }
};
int main(void) { return jogo_rodar(testes, ATE) ? 1 : 0; }
