# public/wasm

Binários de WebAssembly que as fases do navegador (versão 2) carregam sob demanda.

| Pasta | O que é | Tamanho | No git? |
|---|---|---|---|
| `php/` | PHP 8.3 em WebAssembly (pacote `php-wasm` 0.2.0, Apache-2.0) | ~12 MB | não (só LICENCA, NOTICE e MANIFESTO.json) |

Como obter: `npm ci && npm run wasm:php`. O script copia o necessário de `node_modules/php-wasm` e confere o
sha256 contra `php/MANIFESTO.json`. Em produção rode `npm run build:producao` (o mesmo passo, e depois o build) (ou publique a pasta
`public/wasm/php/` junto com o site). Sem eles, a fase de PHP mostra "O PHP não carregou" e só ela é afetada.

O SQLite do banco de mentira (`sql.js`, MIT, 0,7 MB) vem pelo `npm` e entra no pacote do worker de PHP;
o interpretador de C é TypeScript e não usa WebAssembly (veja docs/v2-navegador.md).
