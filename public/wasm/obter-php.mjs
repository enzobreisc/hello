// Copia o PHP 8.3 em WebAssembly (pacote php-wasm, de node_modules) para public/wasm/php/.
// Uso: npm run wasm:php   (depois de npm ci). Os arquivos copiados não vão para o git (12 MB).
// Sai com erro (código 1) se o .wasm não for o do MANIFESTO.json (nome ou sha256): no CI e no build de produção isso para o passo.
import { copyFileSync, createReadStream, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const origem = join(aqui, '..', '..', 'node_modules', 'php-wasm');
const destino = join(aqui, 'php');

if (!existsSync(origem)) {
    console.error('php-wasm não está em node_modules. Rode "npm ci" primeiro.');
    process.exit(1);
}
mkdirSync(destino, { recursive: true });

const glue = readFileSync(join(origem, 'php8.3-web.mjs'), 'utf8');
const wasm = /([0-9a-f]{40}\.wasm)/.exec(glue)?.[1];
const manifestoDoJogo = JSON.parse(readFileSync(join(destino, 'MANIFESTO.json'), 'utf8'));
if (!wasm) {
    console.error('Não achei o .wasm do PHP 8.3 em php8.3-web.mjs.');
    process.exit(1);
}
const arquivos = readdirSync(origem).filter((f) => (f.endsWith('.mjs') && !f.includes('_sdl') && !/^php8\.[0-5]-node/.test(f)) || f === wasm || f === 'package.json');
for (const f of arquivos) copyFileSync(join(origem, f), join(destino, f));
for (const sub of ['stdlib', 'mapped']) {
    if (existsSync(join(origem, sub))) {
        mkdirSync(join(destino, sub), { recursive: true });
        for (const f of readdirSync(join(origem, sub))) copyFileSync(join(origem, sub, f), join(destino, sub, f));
    }
}

const hash = createHash('sha256');
createReadStream(join(destino, wasm))
    .on('data', (d) => hash.update(d))
    .on('end', () => {
        const versao = JSON.parse(readFileSync(join(origem, 'package.json'), 'utf8')).version;
        console.log(`php-wasm ${versao}: ${arquivos.length} arquivos copiados para public/wasm/php/`);
        const obtido = hash.digest('hex');
        const manifesto = manifestoDoJogo;
        if (manifesto.arquivo !== wasm) {
            console.error(`ATENÇÃO: o pacote traz ${wasm}, mas o MANIFESTO.json espera ${manifesto.arquivo}.`);
            process.exitCode = 1;
        }
        console.log(`${wasm} sha256 ${obtido}`);
        if (manifesto.sha256 !== obtido) {
            console.error(`ATENÇÃO: o sha256 não bate com MANIFESTO.json (${manifesto.sha256}). Confira a versão do php-wasm.`);
            process.exitCode = 1;
        } else if (process.exitCode !== 1) {
            console.log('sha256 conferido com MANIFESTO.json: ok.');
        }
    });
