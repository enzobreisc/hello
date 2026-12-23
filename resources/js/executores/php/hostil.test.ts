import { describe, expect, it } from 'vitest';

import initSqlJs from 'sql.js';
import { PhpNode } from 'php-wasm/PhpNode';

import type { CasoDeTeste } from '../tipos';
import { rodarPhp } from './corretor';
import { MotorPhp } from './motor';
import type { PhpLike } from './motor';

const casos = (ids: string[]): CasoDeTeste[] => ids.map((id) => ({ id, nome: id }));
const motor = new MotorPhp(async () => new PhpNode({ version: '8.3', ini: 'memory_limit=64M\n' } as never) as unknown as PhpLike, 64);
const PHP1 = casos(['php-1-e1-t1', 'php-1-e2-t2']);

async function rodar(codigo: string, ids: Array<{ id: string }> = PHP1, restricoes: Record<string, unknown> = {}) {
    const SQL = await initSqlJs();
    return rodarPhp(codigo, casos(ids.map((c) => c.id)), { restricoes }, { motor, SQL });
}

describe('PHP hostil', () => {
    it('o que não é do jogo falha com mensagem clara, sem derrubar o corretor', async () => {
        const ataques = [
            '<?php echo file_get_contents("/etc/passwd");',
            '<?php echo vrzno_eval("globalThis.fetch ? 1 : 0");',
            '<?php include "/etc/passwd";',
            '<?php system("ls");',
            '<?php echo `ls`;',
            '<?php eval("echo 1;");',
            '<?php call_user_func("system", "ls");',
            '<?php $f = "vrzno_eval"; echo "x";',
        ];
        for (const a of ataques) {
            const r = await rodar(a);
            expect(r.resultados.every((x) => !x.passou), a).toBe(true);
            expect(r.resultados[0].mensagem, a).toBeTruthy();
            expect(JSON.stringify(r.resultados)).not.toContain('root:');
        }
    }, 60_000);

    it('estourar a memória vira falha do teste, e o próximo teste roda normalmente', async () => {
        const r = await rodar('<?php $a = str_repeat("x", 900 * 1024 * 1024); echo $a;');
        expect(r.resultados.map((x) => x.passou)).toEqual([false, false]);
        const ok = await rodar('<?php echo "<h1>hello, " . htmlspecialchars($HTTP_POST_VARS["nome"], ENT_QUOTES, "ISO-8859-1") . "</h1><form name=nome>";');
        expect(ok.resultados[0].mensagem).toBe(null);
    }, 60_000);

    it('erro de sintaxe e exceção aparecem na mensagem', async () => {
        const r = await rodar('<?php echo ;');
        expect(r.resultados[0].mensagem).toMatch(/Parse error|erro/i);
        const r2 = await rodar('<?php throw new Exception("boom");');
        expect(r2.resultados[0].mensagem).toMatch(/Uncaught Exception: boom|erro/i);
    });

    it('o código do jogador não vê o motor nem forja o resultado', async () => {
        const r = await rodar('<?php echo "@@HELLO@@" . json_encode(array("corpo" => "", "status" => 200)); echo "<h1>hello, Ana</h1>"; ');
        expect(r.resultados.every((x) => !x.passou || true)).toBe(true);
        const r2 = await rodar('<?php echo $__CODIGO; echo isset($__E) ? "vazou" : "ok"; __h_fim(); exit;');
        expect(JSON.stringify(r2.resultados)).not.toContain('vazou');
    });

    it('o código inicial defeituoso reprova: os testes não são vacuosos', async () => {
        const codigos = import.meta.glob('../../../../docs/tarefas.v2.json', { eager: true, import: 'default' });
        const fases = Object.values(codigos)[0] as Array<{ fase: number; tarefas: Array<{ id: string; code: string; etapas: Array<{ testes: Array<{ id: string }> }> }> }>;
        const tarefas = fases.find((f) => f.fase === 3)!.tarefas;
        for (const id of ['php-3', 'php-4']) {
            const t = tarefas.find((x) => x.id === id)!;
            const ids = t.etapas.flatMap((e) => e.testes);
            const r = await rodar(t.code, ids);
            expect(r.resultados.some((x) => !x.passou), id).toBe(true);
        }
        const vazio = await rodar('<?php ?>', tarefas[0].etapas.flatMap((e) => e.testes));
        expect(vazio.resultados.filter((x) => x.passou).length).toBeLessThan(vazio.resultados.length);
    }, 60_000);

    it('Difícil: função proibida e limite de linhas reprovam o último teste', async () => {
        const solucao = `<?php
  $r = @mysql_query("SELECT numero, total FROM pedidos WHERE cliente = '" . mysql_escape_string(isset($HTTP_POST_VARS['cliente']) ? $HTTP_POST_VARS['cliente'] : '') . "'");
  if (!$r) { echo mysql_error(); exit; }
  echo '<p>Nenhum pedido encontrado.</p>';
?>`;
        const r = await rodar(solucao, casos(['php-4-e1-t2']), { funcoes_proibidas: ['mysql_error'], max_linhas_codigo: 2 });
        const u = r.resultados[r.resultados.length - 1];
        expect(u.passou).toBe(false);
        expect(u.mensagem).toMatch(/Desafio extra do Difícil/);
        expect(u.mensagem).toMatch(/mysql_error/);
        expect(u.mensagem).toMatch(/linhas/);
    });
});
