import { describe, expect, it } from 'vitest';

import { escanear } from './escaner';
import type { LinguagemDeChaves } from './escaner';

const lista = (l: LinguagemDeChaves, t: string) => escanear(l, t).map((p) => `${t.slice(p.de, p.ate)}:${p.classe}`);

describe('realce de C', () => {
    it('palavra, tipo, número e função', () => {
        expect(lista('c', 'int x = sizeof(int) + 0x1F;')).toEqual(['int:tipo', 'sizeof:palavra', 'int:tipo', '0x1F:numero']);
        expect(lista('c', 'return incluir(a, 10UL);')).toEqual(['return:palavra', 'incluir:funcao', '10UL:numero']);
    });
    it('struct dá nome de tipo ao que vem depois, e seta não vira palavra', () => {
        expect(lista('c', 'struct Vetor v;')).toEqual(['struct:palavra', 'Vetor:tipo']);
        expect(lista('c', 'a->n = a->cap;')).toEqual([]);
    });
    it('comentário de linha e de várias linhas', () => {
        expect(lista('c', 'x; // fim\ny;')).toEqual(['// fim:comentario']);
        expect(lista('c', 'a /* um\ndois */ b')).toEqual(['/* um\ndois */:comentario']);
        expect(lista('c', 'a /* sem fim\nb')).toEqual(['/* sem fim\nb:comentario']);
    });
    it('texto com aspas escapadas e caractere', () => {
        expect(lista('c', 'printf("a \\"b\\" // não\\n", \'x\');')).toEqual(['printf:funcao', '"a \\"b\\" // não\\n":texto', "'x':texto"]);
    });
    it('texto aberto não passa da linha', () => {
        expect(lista('c', 'x = "abre\nreturn 1;')).toEqual(['"abre:texto', 'return:palavra', '1:numero']);
    });
    it('diretiva só no começo da linha', () => {
        expect(lista('c', '#include <stdio.h>\nint main() { return 0; }')).toEqual(['#include <stdio.h>:preproc', 'int:tipo', 'main:funcao', 'return:palavra', '0:numero']);
        expect(lista('c', '  #define N 3 // três')).toEqual(['#define N 3 :preproc', '// três:comentario']);
    });
});

describe('realce de PHP', () => {
    const pagina = '<?php\n  $nome = $_POST[\'nome\'];\n  echo "<h1>oi, $nome</h1>"; // diz\n?>\n<form action="hello.php">\n  <?= $nome ?>\n</form>';
    it('abre e fecha o PHP, variável, texto com variável por dentro e comentário', () => {
        expect(lista('php', pagina)).toEqual([
            '<?php:preproc',
            '$nome:variavel',
            "$_POST:variavel",
            "'nome':texto",
            'echo:palavra',
            '"<h1>oi, :texto',
            '$nome:variavel',
            '</h1>":texto',
            '// diz:comentario',
            '?>:preproc',
            '<form:palavra',
            'action:tipo',
            '"hello.php":texto',
            '<?=:preproc',
            '$nome:variavel',
            '?>:preproc',
            '</form:palavra',
        ]);
    });
    it('palavras sem diferença de caixa, # é comentário, e membro de objeto não é palavra', () => {
        expect(lista('php', '<?php IF ($a) { # nota\n $o->list(); }')).toEqual(['<?php:preproc', 'IF:palavra', '$a:variavel', '# nota:comentario', '$o:variavel', 'list:funcao']);
    });
    it('?> encerra comentário de linha e o HTML de fora não ganha palavras do PHP', () => {
        expect(lista('php', '<?php // x ?>if (1)')).toEqual(['<?php:preproc', '// x :comentario', '?>:preproc']);
    });
    it('\\$ escapado não é variável', () => {
        expect(lista('php', '<?php echo "custa \\$5 e $x";')).toEqual(['<?php:preproc', 'echo:palavra', '"custa \\$5 e :texto', '$x:variavel', '":texto']);
    });
});

describe('realce de JavaScript', () => {
    it('palavra, função, seta, texto e crase de várias linhas', () => {
        expect(lista('js', 'const f = (t) => t.map(x => x * 2);')).toEqual(['const:palavra', 'map:funcao', '2:numero']);
        expect(lista('js', 'let s = `a\nb`;')).toEqual(['let:palavra', '`a\nb`:texto']);
    });
    it('Promise.all é chamada de membro, não palavra reservada', () => {
        expect(lista('js', 'return Promise.all(xs);')).toEqual(['return:palavra', 'all:funcao']);
    });
});

describe('o leitor com o código real das tarefas', () => {
    it('nunca sobrepõe pedaços, não sai da string e aguenta texto cortado', () => {
        const amostras = [
            'a->v = realloc(a->v, 3);\n/* x',
            '<?php\n$x = "abre',
            '<?php if ($a) { ?>\n<b class="a>',
            '`aberta ${x}',
            "'",
            '"',
            '/*',
            '#',
            '<?',
        ];
        for (const l of ['c', 'php', 'js'] as const) {
            for (const t of amostras) {
                const ps = escanear(l, t);
                let fim = 0;
                for (const p of ps) {
                    expect(p.de).toBeGreaterThanOrEqual(fim);
                    expect(p.ate).toBeGreaterThan(p.de);
                    expect(p.ate).toBeLessThanOrEqual(t.length);
                    fim = p.ate;
                }
            }
        }
    });
});
