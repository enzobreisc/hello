import type { Contexto, TestePhp } from './apoio';
import { contem, esperar, exigirLocation, hashDe, q, semAvisos, semLocation } from './apoio';

const RECUSA = '<p>Login ou senha errados.</p>';
const PAINEL = `<?php
  session_start();
  echo (isset($id) && $id) ? 'dentro' : 'fora';
?>`;

async function preparar(x: Contexto): Promise<void> {
    const h = await hashDe(x, 'segredo');
    x.banco.run(`INSERT INTO usuarios (id, login, hash) VALUES (7, 'ana', '${q(h)}'), (8, 'bia', '${q(h)}'), (9, 'vazio', '')`);
}

export const PHP2: TestePhp[] = [
    {
        id: 'php-2-e1-t1',
        rodar: async (x) => {
            await preparar(x);
            const r = await x.c.post({ login: 'ana', senha: 'segredo' });
            semAvisos(r);
            exigirLocation(r, 'painel.php', 'login certo');
            esperar(x.c.sessao('id') === 7, `A sessão devia guardar o id da Ana (7); guardou ${String(x.c.sessao('id'))}. Use session_register('id').`);
        },
    },
    {
        id: 'php-2-e1-t2',
        rodar: async (x) => {
            await preparar(x);
            const r = await x.c.post({ login: 'ana', senha: 'errada' });
            semAvisos(r);
            contem(r, RECUSA, 'senha errada');
            semLocation(r, 'senha errada');
        },
    },
    {
        id: 'php-2-e1-t3',
        rodar: async (x) => {
            await preparar(x);
            const linhas = x.banco.linhas("SELECT hash FROM usuarios WHERE login = 'bia'");
            esperar(String(linhas[0]?.[0]).startsWith('$1$'), 'O cadastro de teste devia ter só o hash.');
            const r = await x.c.post({ login: 'bia', senha: 'segredo' });
            semAvisos(r);
            exigirLocation(r, 'painel.php', 'usuário que só tem hash');
            const r2 = await x.c.post({ login: 'bia', senha: 'segredo2' });
            semLocation(r2, 'senha parecida');
        },
    },
    {
        id: 'php-2-e2-t1',
        rodar: async (x) => {
            await preparar(x);
            const a = await x.c.post({ login: 'ana', senha: 'errada' });
            const z = await x.c.post({ login: 'zz', senha: 'segredo' });
            semAvisos(z);
            esperar(a.corpo === z.corpo, `Login inexistente e senha errada precisam dar a mesma página. Senha errada: "${a.corpo.trim()}"; login inexistente: "${z.corpo.trim()}".`);
            semLocation(z, 'login inexistente');
        },
    },
    {
        id: 'php-2-e2-t2',
        rodar: async (x) => {
            await preparar(x);
            const r = await x.c.post({ login: '', senha: '' });
            semAvisos(r);
            contem(r, RECUSA, 'campos vazios');
            semLocation(r, 'campos vazios');
        },
    },
    {
        id: 'php-2-e2-t3',
        rodar: async (x) => {
            await preparar(x);
            const r = await x.c.post({});
            semAvisos(r, 'POST sem campos');
            contem(r, RECUSA, 'campos ausentes');
            semLocation(r, 'campos ausentes');
        },
    },
    {
        id: 'php-2-e2-t4',
        rodar: async (x) => {
            await preparar(x);
            const r = await x.c.post({ login: 'vazio', senha: '' });
            semAvisos(r);
            semLocation(r, 'usuário com hash vazio');
            contem(r, RECUSA, 'usuário com hash vazio');
        },
    },
    {
        id: 'php-2-e3-t1',
        rodar: async (x) => {
            await preparar(x);
            for (let i = 0; i < 5; i++) {
                const r = await x.c.post({ login: 'ana', senha: `errada${i}` });
                semAvisos(r);
                contem(r, RECUSA, `tentativa errada ${i + 1}`);
            }
            const r = await x.c.post({ login: 'ana', senha: 'segredo' });
            semAvisos(r);
            contem(r, '<p>Muitas tentativas. Tente em 15 minutos.</p>', 'sexta tentativa, com a senha certa');
            semLocation(r, 'sexta tentativa, com a senha certa');
        },
    },
    {
        id: 'php-2-e3-t2',
        rodar: async (x) => {
            await preparar(x);
            for (let i = 0; i < 5; i++) await x.c.post({ login: 'ana', senha: `errada${i}` });
            const bloqueada = await x.c.post({ login: 'ana', senha: 'segredo' });
            contem(bloqueada, 'Muitas tentativas', 'antes dos 15 minutos');
            x.c.avancar(16 * 60);
            const r = await x.c.post({ login: 'ana', senha: 'segredo' });
            semAvisos(r);
            exigirLocation(r, 'painel.php', 'depois de 16 minutos');
        },
    },
    {
        id: 'php-2-e3-t3',
        rodar: async (x) => {
            await preparar(x);
            const c = x.c;
            // sair.php e painel.php são arquivos do mesmo "servidor": o primeiro é o do jogador (se enviou), o segundo é só do teste.
            const e = await c.post({ login: 'ana', senha: 'segredo' });
            exigirLocation(e, 'painel.php', 'entrar antes de sair');
            const dentro = await c.get({}, 'painel.php');
            esperar(dentro.corpo === 'dentro', 'Antes de sair, a sessão devia guardar quem entrou.');
            const s = await c.get({}, 'sair.php');
            semAvisos(s, 'sair.php');
            exigirLocation(s, 'hello.php', 'sair.php');
            const fora = await c.get({}, 'painel.php');
            esperar(fora.corpo === 'fora', 'Depois de sair.php, o painel ainda achou o id na sessão: faltou session_unset()/session_destroy().');
        },
    },
];

/** Arquivos que só existem no teste (o painel que lê a sessão). `sair.php` é do jogador. */
export const EXTRAS_PHP2 = { 'painel.php': PAINEL };
