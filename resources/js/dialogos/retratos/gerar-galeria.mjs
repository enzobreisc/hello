// Gera galeria.html (estático) a partir de galeria.tsx, usando o Vite do projeto.
// Uso, na raiz do repositório: node resources/js/dialogos/retratos/gerar-galeria.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createServer } from 'vite';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = resolve(aqui, '../../../..');

const servidor = await createServer({
    root: raiz,
    configFile: false,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false },
});

try {
    const modulo = await servidor.ssrLoadModule('/resources/js/dialogos/retratos/galeria.tsx');
    const css = await readFile(resolve(aqui, 'retrato.css'), 'utf8');
    const html = modulo.gerarGaleria(css);
    await writeFile(resolve(aqui, 'galeria.html'), html);
    console.log(`galeria.html: ${Math.round(html.length / 1024)} KB`);
} finally {
    await servidor.close();
}
