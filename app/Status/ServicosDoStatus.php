<?php

namespace App\Status;

use App\BancoDescartavel\Servidor;
use Illuminate\Support\Facades\Cache;
use Throwable;

/**
 * Estado dos serviços para a página de status, com checagem leve.
 *
 * O app é "no ar" por definição: se esta linha roda, o Laravel respondeu. O banco do jogo não ganha ping
 * próprio: a página já lê os números dele, e a leitura que deu certo é a prova. Já o banco descartável não é
 * usado por nenhuma leitura da página, então é sondado com um SELECT 1. Como o plano gratuito do Neon
 * suspende o banco ocioso e cobra as horas acordado, a sonda fica em cache: 30 min quando está no ar, 1 min
 * quando está fora (para voltar logo a aparecer).
 *
 * Nenhuma mensagem de erro sai daqui: o PDOException traz host, porta e nome do banco.
 */
class ServicosDoStatus
{
    public const NO_AR = 'no_ar';

    public const FORA = 'fora';

    private const CHAVE_DESCARTAVEL = 'status:banco-descartavel';

    private const TTL_NO_AR = 1800;

    private const TTL_FORA = 60;

    /** @return list<array{nome: string, estado: string}> */
    public function verificar(bool $bancoDoJogoNoAr): array
    {
        return [
            ['nome' => 'Aplicação', 'estado' => self::NO_AR],
            ['nome' => 'Banco do jogo', 'estado' => $bancoDoJogoNoAr ? self::NO_AR : self::FORA],
            ['nome' => 'Banco descartável', 'estado' => $this->bancoDescartavelNoAr() ? self::NO_AR : self::FORA],
        ];
    }

    public function bancoDescartavelNoAr(): bool
    {
        $guardado = Cache::get(self::CHAVE_DESCARTAVEL);
        if ($guardado !== null) {
            return (bool) $guardado;
        }

        $noAr = $this->sondar();
        Cache::put(self::CHAVE_DESCARTAVEL, $noAr, $noAr ? self::TTL_NO_AR : self::TTL_FORA);

        return $noAr;
    }

    /** Uma conexão e um SELECT 1 com o usuário de administração do banco descartável. Qualquer erro vira "fora". */
    protected function sondar(): bool
    {
        try {
            $servidor = Servidor::daConfig();
            $credenciais = $servidor->credenciaisDeAdmin();
            $pdo = $servidor->conectar($credenciais['usuario'], $credenciais['senha']);
            $pdo->query('SELECT 1')->fetchColumn();

            return true;
        } catch (Throwable) {
            return false;
        }
    }
}
