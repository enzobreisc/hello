/* Etapa 1 · Achar os pares sem repetir valores iguais. */
void pares(const int *v, int n, int alvo)
{
    /* l começa no menor (esquerda), r no maior (direita). */
    int l = 0, r = n - 1;

    while (l < r) {
        int soma = v[l] + v[r];

        /* Soma pequena demais: o menor número precisa subir. */
        if (soma < alvo) l++;
        /* Soma grande demais: o maior número precisa descer. */
        else if (soma > alvo) r--;
        else {
            /* Achou um par: imprima 'a + b'. */
            printf("%d + %d\n", v[l], v[r]);
            /* Pule TODOS os valores iguais ao que acabou de usar, nos dois lados. */
            while (v[l] == v[l + 1]) l++;
            l++;
            while (v[r] == v[r - 1]) r--;
            r--;
        }
    }
}
