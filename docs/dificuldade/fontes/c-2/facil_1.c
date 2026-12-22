/* Etapa 1 · Pares que somam o alvo, sem repetir.
   A lista v está em ORDEM CRESCENTE. Truque: um dedo (l) no menor número e outro dedo (r) no maior.
     - soma pequena demais -> o dedo da esquerda anda para a direita (número maior);
     - soma grande demais  -> o dedo da direita anda para a esquerda (número menor);
     - soma certa          -> imprima o par e pule os valores repetidos.
   Troque cada ____. */
void pares(const int *v, int n, int alvo)
{
    int l = 0, r = ____;               /* l na primeira posição; r na última (n - 1) */

    while (l < r) {
        int soma = v[l] + v[r];

        if (soma < alvo) l++;          /* pequena demais */
        else if (soma > alvo) ____;    /* grande demais: o dedo da direita volta um passo */
        else {
            printf("%d + %d\n", v[l], v[r]);
            /* Pule todos os valores iguais ao que acabou de usar, em cada lado. */
            while (v[l] == v[l + ____]) l++;
            l++;
            while (v[r] == v[r - 1]) r--;
            r--;
        }
    }
}
