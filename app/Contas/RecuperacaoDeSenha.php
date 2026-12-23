<?php

namespace App\Contas;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

/**
 * "Esqueci a senha". O pedido devolve sempre a mesma coisa, exista ou não a conta; o e-mail sai depois da resposta.
 * O token tem 64 caracteres aleatórios, vale 30 minutos e serve uma vez: só o SHA-256 dele fica no banco (com
 * essa entropia, um hash rápido basta e permite buscar direto pelo índice).
 */
final class RecuperacaoDeSenha
{
    public const VALIDADE_EM_MINUTOS = 30;

    /** Gera o token e manda o e-mail, se houver conta com este endereço. Nunca diz se havia. */
    public function pedir(string $email): void
    {
        $conta = Jogador::where('email', Email::normalizar($email))->whereNotNull('password')->first();
        if ($conta === null) {
            return;
        }

        $token = Str::random(64);
        DB::transaction(function () use ($conta, $token) {
            // Um pedido novo invalida os anteriores: só o último link vale.
            DB::table('recuperacoes_de_senha')->where('jogador_id', $conta->id)->delete();
            DB::table('recuperacoes_de_senha')->insert([
                'jogador_id' => $conta->id,
                'token_hash' => self::hash($token),
                'criado_em' => now(),
                'expira_em' => now()->addMinutes(self::VALIDADE_EM_MINUTOS),
            ]);
        });

        Mail::to((string) $conta->email)->send(new EmailDeRecuperacao($conta->nome, url("/senha/nova/{$token}"), self::VALIDADE_EM_MINUTOS));
    }

    /** O token ainda vale? (Não gasta o token: a tela de nova senha só pergunta.) */
    public function valido(string $token): bool
    {
        return $this->linha($token) !== null;
    }

    /** Troca a senha e gasta o token. Devolve a conta, ou null se o token não vale mais. */
    public function redefinir(string $token, string $senha): ?Jogador
    {
        return DB::transaction(function () use ($token, $senha) {
            $linha = $this->linha($token, travar: true);
            if ($linha === null) {
                return null;
            }
            $conta = Jogador::find($linha->jogador_id);
            DB::table('recuperacoes_de_senha')->where('jogador_id', $linha->jogador_id)->delete();
            if ($conta === null || $conta->ehVisitante()) {
                return null;
            }

            // Senha nova derruba o "continuar conectado" e as sessões abertas em outros navegadores.
            $conta->forceFill(['password' => $senha, 'remember_token' => Str::random(60)])->save();
            DB::table('sessions')->where('user_id', $conta->id)->delete();

            return $conta;
        });
    }

    /** Apaga os pedidos vencidos (roda a cada pedido novo; a tabela fica pequena). */
    public function limparVencidos(): void
    {
        DB::table('recuperacoes_de_senha')->where('expira_em', '<', now())->delete();
    }

    private function linha(string $token, bool $travar = false): ?object
    {
        if (strlen($token) !== 64) {
            return null;
        }
        $consulta = DB::table('recuperacoes_de_senha')->where('token_hash', self::hash($token))->where('expira_em', '>', Carbon::now());

        return ($travar ? $consulta->lockForUpdate() : $consulta)->first();
    }

    private static function hash(string $token): string
    {
        return hash('sha256', $token);
    }
}
