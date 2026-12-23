<?php

namespace App\Contas;

use App\Dificuldade\Modo;
use App\Support\TimestampsEmPortugues;
use Illuminate\Foundation\Auth\User as Authenticatable;

/**
 * Quem joga. Começa como visitante (sem e-mail nem senha) e, se criar conta
 * depois, o mesmo registro recebe os dados: progresso e tentativas continuam.
 *
 * @property int $id
 * @property string|null $nome
 * @property string|null $email
 * @property string|null $password
 * @property Modo $modo
 */
class Jogador extends Authenticatable
{
    use TimestampsEmPortugues;

    protected $table = 'jogadores';

    /** @var array<string, mixed> */
    protected $attributes = ['modo' => 'normal'];

    /** @var list<string> */
    protected $fillable = ['nome', 'email', 'password', 'modo'];

    /** @var list<string> */
    protected $hidden = ['password', 'remember_token'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['password' => 'hashed', 'modo' => Modo::class];
    }

    public function ehVisitante(): bool
    {
        return $this->email === null;
    }

    /** Transforma o visitante em conta, no mesmo registro. */
    public function virarConta(string $nome, string $email, string $senha): self
    {
        $this->forceFill(['nome' => $nome, 'email' => $email, 'password' => $senha])->save();

        return $this;
    }
}
