typedef struct { int *v; int n, cap; } Vetor;
struct par { int a, b; struct par *prox; };

int incluir(Vetor *a, int x) {}
void liberar(Vetor *a) {}
int ler_urnas(const char *texto, Vetor *a) {}
int comparar(const void *x, const void *y) {}
struct par *achar_pares(const Vetor *o, int alvo, int *erro) {}
struct par *inverter(struct par *p) {}
void liberar_pares(struct par *p) {}
void apurar(const char *texto, int alvo) {}
