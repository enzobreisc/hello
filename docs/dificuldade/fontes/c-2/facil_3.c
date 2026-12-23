/* Etapa 3 · Grande e no limite do int.
   Um int guarda no máximo 2.147.483.647. Somar 1 + 2.147.483.647 não cabe: o resultado "dá a volta" e
   fica negativo, e o programa acusa um par que não existe. Faça a soma num tipo maior. Troque cada ____. */
void pares(const int *v, int n, int alvo)
{
    int l = 0, r = n - 1;

    while (l < r) {
        /* long long tem 64 bits. Converta UM dos lados antes de somar: o outro acompanha. */
        long long soma = (____)v[l] + v[r];

        if (soma < alvo) l++;
        else if (soma > alvo) r--;
        else {
            printf("%d + %d\n", v[l], v[r]);
            do l++; while (l < r && v[l] == v[l - 1]);
            do r--; while (l < r && v[r] == v[r + 1]);
        }
    }
}
