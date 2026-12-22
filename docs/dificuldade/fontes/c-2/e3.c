/* Etapa 3 · Grande e no limite do int. */
void pares(const int *v, int n, int alvo)
{
    int l = 0, r = n - 1;

    while (l < r) {
        /* A soma de dois int pode passar de INT_MAX e "dar a volta" (virar negativa).
           Em long long (64 bits) ela nunca estoura com dois int. */
        long long soma = (long long)v[l] + v[r];

        /* Comparar long long com int é seguro: o int é promovido. */
        if (soma < alvo) l++;
        else if (soma > alvo) r--;
        else {
            printf("%d + %d\n", v[l], v[r]);
            do l++; while (l < r && v[l] == v[l - 1]);
            do r--; while (l < r && v[r] == v[r + 1]);
        }
    }
}
