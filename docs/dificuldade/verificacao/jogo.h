/* Alocador do jogo (versão para conferir as soluções no computador).
 * Imita o que o corretor da versão 2 faz: conta blocos vivos, pode falhar
 * na N-ésima chamada, enche o bloco liberado com 0xDD e acusa free duplicado.
 * Este arquivo vem ANTES do código do jogador. */
#ifndef JOGO_H
#define JOGO_H
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <limits.h>
#include <ctype.h>

typedef struct jogo_bloco { unsigned long marca; size_t tam; } jogo_bloco;
#define JOGO_VIVO 0xA110C8EDUL
#define JOGO_MORTO 0xDEADF4EEUL

static long j_vivos = 0, j_malloc = 0, j_realloc = 0, j_free = 0;
static long j_free_duplo = 0, j_free_invalido = 0;
static long j_falha_malloc_em = 0;  /* a N-ésima chamada a malloc devolve NULL (0 = nunca) */
static long j_falha_realloc_em = 0; /* idem para realloc */

static void jogo_zerar(void)
{
    j_vivos = j_malloc = j_realloc = j_free = 0;
    j_free_duplo = j_free_invalido = 0;
    j_falha_malloc_em = j_falha_realloc_em = 0;
}

static void *jogo_malloc(size_t n)
{
    jogo_bloco *b;
    j_malloc++;
    if (j_falha_malloc_em && j_malloc == j_falha_malloc_em) return NULL;
    b = (jogo_bloco *)malloc(sizeof(jogo_bloco) + n);
    if (b == NULL) return NULL;
    b->marca = JOGO_VIVO;
    b->tam = n;
    j_vivos++;
    return (void *)(b + 1);
}

static void jogo_free(void *p)
{
    jogo_bloco *b;
    if (p == NULL) return;
    b = (jogo_bloco *)p - 1;
    j_free++;
    if (b->marca == JOGO_MORTO) { j_free_duplo++; return; }
    if (b->marca != JOGO_VIVO) { j_free_invalido++; return; }
    b->marca = JOGO_MORTO;
    memset(b + 1, 0xDD, b->tam);   /* o bloco fica guardado, para acusar uso depois do free */
    j_vivos--;
}

static void *jogo_realloc(void *p, size_t n)
{
    jogo_bloco *b;
    void *novo;
    j_realloc++;
    if (j_falha_realloc_em && j_realloc == j_falha_realloc_em) return NULL;
    if (p == NULL) {
        novo = jogo_malloc(n);
        if (novo != NULL) j_malloc--;   /* não conta como malloc do jogador */
        return novo;
    }
    b = (jogo_bloco *)p - 1;
    if (b->marca != JOGO_VIVO) { j_free_invalido++; return NULL; }
    novo = jogo_malloc(n);
    if (novo == NULL) return NULL;
    j_malloc--;
    memcpy(novo, p, b->tam < n ? b->tam : n);
    jogo_free(p);
    j_free--;                        /* o free interno não conta como free do jogador */
    return novo;
}

#define malloc(n) jogo_malloc(n)
#define realloc(p, n) jogo_realloc((p), (n))
#define free(p) jogo_free(p)

/* Pequeno arcabouço de testes: cada teste devolve 0 se passou. */
static char j_msg[256];
#define PROVA(cond, texto) do { if (!(cond)) { sprintf(j_msg, "%s", texto); return 1; } } while (0)

typedef struct { const char *id; int etapa; int (*fn)(void); } jogo_teste;

static int jogo_rodar(const jogo_teste *ts, int ate)
{
    int i, falhas = 0;
    for (i = 0; ts[i].id != NULL; i++) {
        if (ts[i].etapa > ate) continue;
        jogo_zerar();
        j_msg[0] = '\0';
        if (ts[i].fn() == 0) printf("OK %s\n", ts[i].id);
        else { printf("FALHOU %s: %s\n", ts[i].id, j_msg); falhas++; }
    }
    return falhas;
}
#endif
