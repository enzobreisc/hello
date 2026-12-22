/* Etapa 2 · Listas pequenas e estranhas.
   Na etapa 1 o pulo lia v[l + 1] sem olhar se ainda estava dentro da lista. Com 5 5 5 5 5 o dedo anda
   até depois do fim e lê memória que não é sua. Conserte: o teste "l < r" tem de vir ANTES de ler v[l].
   Troque cada ____. */
void pares(const int *v, int n, int alvo)
{
    int l = 0, r = n - 1;

    while (l < r) {                    /* lista vazia (r = -1) e de um item (l = r = 0) nem entram aqui */
        int soma = v[l] + v[r];

        if (soma < alvo) l++;
        else if (soma > alvo) r--;
        else {
            printf("%d + %d\n", v[l], v[r]);
            /* do { ... } while: anda UM passo e só repete se ainda estiver na lista E o valor se repetir. */
            do l++; while (____ && v[l] == v[l - 1]);
            do r--; while (l < r && v[r] == v[r + ____]);
        }
    }
}
