/* Alocador do jogo (versão para conferir as soluções no computador).
 * Imita o que o corretor da versão 2 faz: conta blocos vivos, pode falhar
 * na N-ésima chamada, enche o bloco liberado com 0xDD e acusa free duplicado.
 * Este arquivo vem ANTES do código do jogador. */
#ifndef JOGO_H
#define JOGO_H
#pragma GCC diagnostic ignored "-Wunused-function"
#pragma GCC diagnostic ignored "-Wunused-variable"
#define _DEFAULT_SOURCE
#define _DARWIN_C_SOURCE
#include <stdio.h>
#include <stdarg.h>
#include <setjmp.h>
#include <signal.h>
#include <time.h>
#include <sys/mman.h>
#include <unistd.h>
#include <stdlib.h>
#include <string.h>
#include <limits.h>
#include <ctype.h>

typedef struct jogo_bloco { unsigned long marca; size_t tam; } jogo_bloco;
#define JOGO_VIVO 0xA110C8EDUL
#define JOGO_MORTO 0xDEADF4EEUL

static long j_vivos = 0, j_malloc = 0, j_realloc = 0, j_free = 0;
static long j_free_duplo = 0, j_free_invalido = 0, j_lido_depois_free = 0;
static long j_falha_malloc_em = 0;  /* a N-ésima chamada a malloc devolve NULL (0 = nunca) */
static long j_falha_realloc_em = 0; /* idem para realloc */

static __attribute__((unused)) void jogo_zerar(void)
{
    j_vivos = j_malloc = j_realloc = j_free = 0;
    j_free_duplo = j_free_invalido = j_lido_depois_free = 0;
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
    if ((size_t)p == ((size_t)-1 / 255) * 0xDD) { j_lido_depois_free++; return; }  /* endereço lido de bloco já liberado */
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

/* printf do jogo: a saída é guardada para ser comparada linha por linha. */
static char j_saida[1 << 23];
static size_t j_saida_n = 0;
static __attribute__((unused)) int jogo_printf(const char *fmt, ...)
{
    va_list ap;
    int n;
    va_start(ap, fmt);
    n = vsprintf(j_saida + j_saida_n, fmt, ap);
    va_end(ap);
    if (n > 0) j_saida_n += (size_t)n;
    return n;
}
/* Leitura fora da lista: o vetor de teste termina exatamente no fim de uma página de memória, e a página
 * seguinte é proibida; qualquer leitura de v[n] derruba o programa, e o teste captura o sinal. */
static jmp_buf j_salto;
static int j_vigiando = 0;
static __attribute__((unused)) void jogo_segv(int s) { (void)s; if (j_vigiando) longjmp(j_salto, 1); _exit(2); }
static __attribute__((unused)) int *jogo_vetor_vigiado(const int *src, int n)
{
    long pg = sysconf(_SC_PAGESIZE);
    size_t bytes = (size_t)(n > 0 ? n : 0) * sizeof(int);
    size_t paginas = (bytes + (size_t)pg - 1) / (size_t)pg;
    char *base = (char *)mmap(NULL, (paginas + 1) * (size_t)pg, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANON, -1, 0);
    int *v;
    mprotect(base + paginas * pg, (size_t)pg, PROT_NONE);
    v = (int *)(base + paginas * pg - bytes);
    if (n > 0) memcpy(v, src, bytes);
    signal(SIGSEGV, jogo_segv);
    signal(SIGBUS, jogo_segv);
    return v;
}
static __attribute__((unused)) void jogo_zerar_saida(void) { j_saida_n = 0; j_saida[0] = '\0'; }

#define printf jogo_printf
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
        jogo_zerar_saida();
        j_msg[0] = '\0';
        if (ts[i].fn() == 0) fprintf(stdout, "OK %s\n", ts[i].id);
        else { fprintf(stdout, "FALHOU %s: %s\n", ts[i].id, j_msg); falhas++; }
    }
    return falhas;
}
#endif
