# Capturas dos palcos

Uma pasta por palco (`abertura`, `viagem1` a `viagem5`, `ponte_asm_sql`, `ponte_sql_md`, `final`). Só o palco, sem barra lateral, em WebP de 1280 × 800, no máximo duas por momento:

| Momento | Arquivos |
| --- | --- |
| Saída | `saida-<nó>.webp` (dois nós) |
| Ida | `ida-<segundo>s.webp` (dois instantes) e `ida-reduzir.webp` (movimento reduzido) |
| Chegada | `chegada-<nó>.webp` (dois nós) |
| Conversa em cena (abertura, pontes e final) | `saida-<nó>.webp` e `chegada-<nó>.webp`, uma de cada, com o balão, 1920 × 1080 reduzida a 1600 |
| Cartões "Quem foi" | `cartoes.webp` |
| Espera do servidor | `abertura/espera-do-servidor.webp` |

## Recapturar

Com `npm run dev` rodando, abra a bancada com `so=1` (só o palco) num navegador de 1280 × 800 e salve a tela; depois `cwebp -q 78 -m 6`.

- Abertura e viagens 1 e 2: `http://localhost:5173/resources/js/cutscenes/abertura/dev/index.html?palco=viagem1&cena=saida&no=s12&so=1`
- Viagens 3 a 5, pontes e final: `http://localhost:5173/resources/js/cutscenes/final/dev/palcos.html?palco=viagem3&cena=ida&t=10&so=1`

- Conversa em cena, com o roteiro de verdade, balão e câmera: `http://localhost:5173/resources/js/cutscenes/final/dev/conversa.html?roteiro=ponte_asm_sql&no=c06` (`roteiro`: `abertura`, `ponte_asm_sql`, `ponte_sql_md`, `final`; `e=<número da escolha>`; `reduzir=1`). Confira em 1920 × 1080, 2560 × 1440 e 1024 × 768. Para o balão sair inteiro, aperte Enter uma vez (completa a fala sem avançar). Em Vite puro, as fontes ficam em `/public/fontes`: sirva-as ou redirecione `/fontes/*` para lá antes da captura.

Parâmetros: `palco`, `cena` (`saida`, `ida`, `chegada`, `cartoes`, `espera`), `no`, `t` (segundo da ida), `congelar=1`, `reduzir=1`. A bancada não toca som, e o navegador de captura deve ficar com o som desligado.
