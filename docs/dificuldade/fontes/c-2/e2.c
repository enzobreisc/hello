/* Etapa 2 · Listas pequenas e estranhas: nunca ler fora de v[0..n-1]. */
void pares(const int *v, int n, int alvo)
{
    int l = 0, r = n - 1;

    /* l < r já resolve lista vazia (r = -1) e de um item (l = r). */
    while (l < r) {
        int soma = v[l] + v[r];

        if (soma < alvo) l++;
        else if (soma > alvo) r--;
        else {
            printf("%d + %d\n", v[l], v[r]);
            /* do ... while anda ao menos um passo e só continua enquanto l < r e o valor repete.
               O teste "l < r" vem ANTES de ler v[l], então nunca lemos fora da lista. */
            do l++; while (l < r && v[l] == v[l - 1]);
            do r--; while (l < r && v[r] == v[r + 1]);
        }
    }
}
