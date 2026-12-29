<?php

namespace App\Contas;

use App\Dificuldade\Modo;
use App\Support\TimestampsEmPortugues;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Support\Carbon;

/**
 * Quem joga. Começa como visitante (sem e-mail nem senha) e, se criar conta
 * depois, o mesmo registro recebe os dados: progresso e tentativas continuam.
 *
 * @property int $id
 * @property string|null $nome
 * @property string|null $email
 * @property string|null $password
 * @property Modo $modo
 * @property string|null $apelido
 * @property string|null $codigo_publico
 * @property bool $fora_do_ranking
 * @property Carbon|null $modo_escolhido_em
 */
class Jogador extends Authenticatable
{
    use TimestampsEmPortugues;

    protected $table = 'jogadores';

    /** @var array<string, mixed> */
    protected $attributes = ['modo' => 'normal', 'fora_do_ranking' => false];

    /** @var list<string> */
    protected $fillable = ['nome', 'email', 'password', 'modo', 'apelido', 'fora_do_ranking', 'modo_escolhido_em'];

    /** @var list<string> */
    protected $hidden = ['password', 'remember_token'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['password' => 'hashed', 'modo' => Modo::class, 'fora_do_ranking' => 'boolean', 'modo_escolhido_em' => 'datetime'];
    }

    protected static function booted(): void
    {
        // Todo jogador nasce com um código público, para aparecer no ranking sem revelar o id.
        static::creating(function (self $jogador): void {
            $jogador->codigo_publico ??= Apelido::gerarCodigo();
        });
    }

    /** O nome que o ranking mostra: o apelido, ou o código público de quem não escolheu. */
    public function nomePublico(): string
    {
        return $this->apelido ?? (string) $this->codigo_publico;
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
