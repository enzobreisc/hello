import { describe, expect, it } from 'vitest';

import initSqlJs from 'sql.js';
import { PhpNode } from 'php-wasm/PhpNode';

import { BancoSql } from './banco';
import { MotorPhp } from './motor';
import type { PhpLike } from './motor';

const req = { metodo: 'GET' as const, get: {}, post: {}, cookies: {}, sessao: {}, agora: 1000 };

describe('motor PHP (php-wasm no Node)', () => {
    it('roda código, shims de 2000 e banco', async () => {
        const SQL = await initSqlJs();
        const banco = new BancoSql(SQL);
        banco.run("INSERT INTO visitas (nome, recado) VALUES ('Bia', 'olá')");
        const motor = new MotorPhp(async () => new PhpNode({ version: '8.3' }) as unknown as PhpLike);
        const r = await motor.requisitar(
            `<?php header('X-Teste: 1'); $r = mysql_query("SELECT nome, recado FROM visitas"); while ($v = mysql_fetch_array($r)) echo htmlspecialchars($v['nome'], ENT_QUOTES, 'ISO-8859-1') . ':' . $v['recado'] . ' ' . $HTTP_GET_VARS['x']; ?>`,
            { ...req, get: { x: 'é' } },
            banco,
        );
        expect(r.corpo).toBe('Bia:olá é');
        expect(r.cabecalhos).toEqual(['X-Teste: 1']);
        expect(r.sql).toHaveLength(1);
        // segunda requisição: o PHP voltou ao zero (funções do jogador podem ser definidas de novo)
        const r2 = await motor.requisitar('<?php function f(){return 7;} echo f(); exit;', req, banco);
        const r3 = await motor.requisitar('<?php function f(){return 8;} echo f();', req, banco);
        expect(r2.corpo).toBe('7');
        expect(r3.corpo).toBe('8');
    });
    it('bloqueia o que é perigoso e mostra erro de PHP como o PHP mostra', async () => {
        const SQL = await initSqlJs();
        const banco = new BancoSql(SQL);
        const motor = new MotorPhp(async () => new PhpNode({ version: '8.3' }) as unknown as PhpLike);
        const r = await motor.requisitar('<?php echo "a"; file_get_contents("/etc/passwd"); echo "b";', req, banco);
        expect(r.corpo).toMatch(/Fatal error: Uncaught Error: Call to undefined function file_get_contents\(\)/);
        const r2 = await motor.requisitar('<?php echo vrzno_eval("1+1");', req, banco);
        expect(r2.corpo).toMatch(/undefined function vrzno_eval/);
        const r3 = await motor.requisitar('<?php echo ;', req, banco);
        expect(r3.corpo).toMatch(/Parse error/);
    });
});
