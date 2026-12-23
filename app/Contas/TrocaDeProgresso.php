<?php

namespace App\Contas;

use Illuminate\Support\Facades\DB;

/**
 * Quem entra em uma conta que já existe, vindo de um visitante com progresso, escolhe qual dos dois
 * progressos fica. Nunca há mescla: o outro é apagado, e só depois de a pessoa escolher.
 */
class TrocaDeProgresso
{
    /** Fica o progresso da conta. O visitante e tudo dele (tentativas, progresso, cenas) são apagados. */
    public function manterConta(Jogador $visitante, Jogador $conta): Jogador
    {
        $this->exigirVisitante($visitante);
        $visitante->delete();

        return $conta;
    }

    /**
     * Fica o progresso do visitante. O registro dele assume nome, e-mail e senha da conta, e a conta antiga
     * é apagada com o que tinha. Assim nada precisa ser copiado de tabela em tabela.
     */
    public function manterVisitante(Jogador $visitante, Jogador $conta): Jogador
    {
        $this->exigirVisitante($visitante);

        DB::transaction(function () use ($visitante, $conta): void {
            $dados = ['nome' => $conta->nome, 'email' => $conta->email, 'password' => $conta->password];
            // O apelido e a escolha do ranking acompanham a conta (o visitante só os tem se já escolheu algum).
            if ($conta->apelido !== null || $visitante->apelido === null) {
                $dados += ['apelido' => $conta->apelido, 'fora_do_ranking' => $conta->fora_do_ranking];
            }
            $conta->delete();

            // Consulta direta: o cast "hashed" não deve refazer o hash de uma senha que já é hash.
            Jogador::whereKey($visitante->id)->update($dados + ['remember_token' => null]);
        });

        return $visitante->refresh();
    }

    private function exigirVisitante(Jogador $visitante): void
    {
        if (! $visitante->ehVisitante()) {
            throw new \LogicException('Só um visitante pode ser trocado por uma conta.');
        }
    }
}
