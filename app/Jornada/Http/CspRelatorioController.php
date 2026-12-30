<?php

namespace App\Jornada\Http;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;

/**
 * Recebe os relatórios de violação da CSP (`report-uri` e `report-to`). Prova, em produção, que a política não
 * quebra nada nem é violada por script de fora. O relatório é entrada hostil de qualquer um da internet:
 *
 * - corpo de no máximo {@see self::CORPO_MAXIMO} bytes (413 acima disso, medido no corpo lido, não só no cabeçalho);
 * - tem de ser JSON válido (400 se não for), nos tipos de conteúdo que os navegadores usam (415 nos outros);
 * - do relatório só se guarda a diretiva violada, e só se tiver a forma de uma diretiva da CSP. URL, trecho de código
 *   e agente do usuário NUNCA são gravados, nem em log: o relatório pode trazer o que a pessoa estava fazendo;
 * - a contagem fica em cache (nada de tabela, nada de gravar por pedido), por dia e por diretiva, com validade de 8 dias;
 * - limite por IP (ver {@see LimitesDeUso::CSP}); a rota não cria sessão nem cookie.
 */
class CspRelatorioController
{
    public const CORPO_MAXIMO = 8192;

    /** Quantos relatórios por corpo são contados (o `report-to` manda uma lista). */
    public const POR_PEDIDO = 10;

    private const TIPOS = ['application/csp-report', 'application/reports+json', 'application/json'];

    public function __invoke(Request $request): Response|JsonResponse
    {
        $tipo = strtolower(trim(explode(';', (string) $request->headers->get('Content-Type'))[0]));
        if (! in_array($tipo, self::TIPOS, true)) {
            return response()->json(['erro' => 'tipo'], 415);
        }

        if ((int) $request->headers->get('Content-Length') > self::CORPO_MAXIMO) {
            return response()->json(['erro' => 'grande'], 413);
        }
        $corpo = $request->getContent();
        if (strlen($corpo) > self::CORPO_MAXIMO) {
            return response()->json(['erro' => 'grande'], 413);
        }

        $json = json_decode($corpo, true, 8);
        if (! is_array($json)) {
            return response()->json(['erro' => 'json'], 400);
        }

        // `report-uri`: {"csp-report": {...}}. `report-to`: [{"type": "csp-violation", "body": {...}}, ...].
        $relatorios = isset($json['csp-report']) ? [$json['csp-report']] : array_map(
            fn ($r) => is_array($r) && ($r['type'] ?? null) === 'csp-violation' ? ($r['body'] ?? null) : null,
            array_slice(array_values($json), 0, self::POR_PEDIDO),
        );

        foreach ($relatorios as $relatorio) {
            if (is_array($relatorio)) {
                self::contar($relatorio['effectiveDirective'] ?? $relatorio['effective-directive'] ?? $relatorio['violated-directive'] ?? $relatorio['violatedDirective'] ?? null);
            }
        }

        return response()->noContent();
    }

    /** Conta uma violação do dia. Diretiva que não parece uma diretiva da CSP conta como "outra". */
    public static function contar(mixed $diretiva): void
    {
        $nome = is_string($diretiva) ? strtolower(trim(explode(' ', $diretiva)[0])) : '';
        $nome = preg_match('/^[a-z]+(-[a-z]+){0,3}$/', $nome) === 1 && strlen($nome) <= 30 ? $nome : 'outra';

        foreach ([self::chave(), self::chave($nome)] as $chave) {
            Cache::add($chave, 0, now()->addDays(8));
            Cache::increment($chave);
        }
    }

    /** Violações de um dia (padrão: hoje), no total ou de uma diretiva. */
    public static function contagem(?string $diretiva = null, ?string $dia = null): int
    {
        return (int) Cache::get(self::chave($diretiva, $dia), 0);
    }

    private static function chave(?string $diretiva = null, ?string $dia = null): string
    {
        return 'csp:violacoes:'.($dia ?? now()->format('Y-m-d')).($diretiva === null ? '' : ":{$diretiva}");
    }
}
