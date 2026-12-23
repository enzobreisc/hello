/* Testes de c-3 (espelham docs/testes/c-3.md). */
#include "jogo.h"
#include SOLUCAO

static struct no fila[1000001];

static void montar(int n)
{
    int i;
    for (i = 0; i < n; i++) { fila[i].val = i + 1; fila[i].prox = (i + 1 < n) ? &fila[i + 1] : NULL; }
}
static int percorre(struct no *p, int *saida, int max)
{
    int k = 0;
    while (p != NULL && k < max) { saida[k++] = p->val; p = p->prox; }
    return k;
}

static int e1_t1(void)
{
    int s[8], k;
    montar(3);
    k = percorre(inverter(&fila[0]), s, 8);
    PROVA(k == 3 && s[0] == 3 && s[1] == 2 && s[2] == 1, "esperado 3 2 1");
    return 0;
}
static int e1_t2(void)
{
    struct no *r;
    montar(3);
    r = inverter(&fila[0]);
    PROVA(j_malloc == 0, "não devia chamar malloc");
    PROVA(r == &fila[2] && r->prox == &fila[1] && r->prox->prox == &fila[0], "os nós deviam ser os mesmos, em ordem inversa");
    return 0;
}
static int e1_t3(void)
{
    struct no *r;
    montar(3);
    r = inverter(&fila[0]);
    PROVA(r->val == 3 && fila[0].prox == NULL, "o 1 devia apontar para NULL e o 3 ser a cabeça");
    return 0;
}
#if ATE >= 2
static int e2_t1(void) { PROVA(inverter(NULL) == NULL, "devia devolver NULL"); return 0; }
static int e2_t2(void)
{
    struct no x; struct no *r;
    x.val = 7; x.prox = NULL;
    r = inverter(&x);
    PROVA(r == &x && r->prox == NULL, "um nó devolve ele mesmo");
    return 0;
}
static int e2_t3(void)
{
    struct no *r;
    montar(2);
    r = inverter(&fila[0]);
    PROVA(r == &fila[1] && r->prox == &fila[0] && fila[0].prox == NULL, "esperado 2 -> 1");
    return 0;
}
#endif
#if ATE >= 3
static int e3_t1(void)
{
    struct no *r;
    clock_t t0 = clock();
    montar(1000000);
    r = inverter(&fila[0]);
    PROVA(r == &fila[999999] && fila[0].prox == NULL && r->prox == &fila[999998], "inversão errada");
    PROVA((double)(clock() - t0) / CLOCKS_PER_SEC < 1.0, "passou de 1 s");
    return 0;
}
static int e3_t2(void)
{
    struct no a, b, c; struct no *r;
    a.val = 1; b.val = 2; c.val = 3;
    a.prox = &b; b.prox = &c; c.prox = &b;
    r = inverter(&a);
    PROVA(r == NULL, "com ciclo devia devolver NULL");
    PROVA(a.prox == &b && b.prox == &c && c.prox == &b, "os ponteiros deviam ficar como estavam");
    return 0;
}
static int e3_t3(void)
{
    int s[16], k, i;
    struct no *r;
    montar(10);
    r = inverter(inverter(&fila[0]));
    PROVA(r == &fila[0], "devia voltar à cabeça original");
    k = percorre(r, s, 16);
    PROVA(k == 10, "perdeu nós");
    for (i = 0; i < 10; i++) PROVA(s[i] == i + 1, "ordem original quebrada");
    return 0;
}
#endif

static const jogo_teste testes[] = {
    { "c-3-e1-t1", 1, e1_t1 }, { "c-3-e1-t2", 1, e1_t2 }, { "c-3-e1-t3", 1, e1_t3 },
#if ATE >= 2
    { "c-3-e2-t1", 2, e2_t1 }, { "c-3-e2-t2", 2, e2_t2 }, { "c-3-e2-t3", 2, e2_t3 },
#endif
#if ATE >= 3
    { "c-3-e3-t1", 3, e3_t1 }, { "c-3-e3-t2", 3, e3_t2 }, { "c-3-e3-t3", 3, e3_t3 },
#endif
    { NULL, 0, NULL }
};
int main(void) { return jogo_rodar(testes, ATE) ? 1 : 0; }
