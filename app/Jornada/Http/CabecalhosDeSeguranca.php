<?php

namespace App\Jornada\Http;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Vite;
use Symfony\Component\HttpFoundation\Response;

/**
 * Cabeçalhos de segurança de toda resposta (páginas, JSON e páginas de erro).
 *
 * - CSP: scripts só do próprio site e com nonce (o Inertia põe o estado da página em JSON, que não executa).
 *   Estilos aceitam `unsafe-inline` porque o React usa `style=""` em cenas e componentes; script nunca.
 *   Nada de `eval`, nem de outro domínio, nem de ser colocado em quadro (frame-ancestors).
 * - Em desenvolvimento, o servidor do Vite (public/hot) é liberado para o HMR funcionar.
 * - HSTS só em HTTPS (atrás do proxy do Render, depende de trustProxies: infraestrutura).
 */
class CabecalhosDeSeguranca
{
    public const ROTA_DE_RELATORIO = '/csp-relatorio';

    public function handle(Request $request, Closure $next): Response
    {
        // O nonce precisa existir antes de a página ser montada: o Vite o põe nas tags de script.
        $nonce = Vite::useCspNonce();

        $resposta = $next($request);

        $resposta->headers->set('Content-Security-Policy', $this->csp($nonce));
        $resposta->headers->set('X-Content-Type-Options', 'nosniff');
        $resposta->headers->set('X-Frame-Options', 'DENY');
        $resposta->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $resposta->headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), serial=()');
        $resposta->headers->set('Cross-Origin-Opener-Policy', 'same-origin');
        // Ninguém de outro site carrega as nossas respostas como recurso (imagem, script, fetch sem CORS).
        $resposta->headers->set('Cross-Origin-Resource-Policy', 'same-origin');
        $resposta->headers->set('Reporting-Endpoints', 'csp-endpoint="'.self::ROTA_DE_RELATORIO.'"');
        // Resposta com sessão ou com dados do jogador não pode ficar em cache de navegador nem de intermediário.
        if ($this->temSessao($resposta)) {
            $resposta->headers->set('Cache-Control', 'no-store, private');
            $resposta->headers->set('Pragma', 'no-cache');
        }
        if ($request->isSecure()) {
            $resposta->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        }

        return $resposta;
    }

    private function csp(string $nonce): string
    {
        $dev = $this->origemDoVite();
        $scripts = "'self' 'nonce-{$nonce}'".($dev === null ? '' : " {$dev}");
        $conexoes = "'self'".($dev === null ? '' : " {$dev} ".preg_replace('#^http#', 'ws', $dev));
        $estilos = "'self' 'unsafe-inline'".($dev === null ? '' : " {$dev}");

        return implode('; ', [
            "default-src 'self'",
            "script-src {$scripts}",
            "style-src {$estilos}",
            "img-src 'self' data: blob:",
            "font-src 'self' data:",
            "connect-src {$conexoes}",
            "media-src 'self' blob: data:",
            "worker-src 'self' blob:",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'none'",
            'report-uri '.self::ROTA_DE_RELATORIO,
            'report-to csp-endpoint',
        ]);
    }

    /**
     * Rota de sessão: a resposta define cookie (sessão, XSRF) ou foi montada para um jogador logado (tem o cookie de sessão
     * na ida). Arquivos estáticos nem passam por aqui; o /saude e o relatório da CSP não têm sessão e ficam fora.
     */
    private function temSessao(Response $resposta): bool
    {
        foreach ($resposta->headers->getCookies() as $cookie) {
            if (in_array($cookie->getName(), [config('session.cookie'), 'XSRF-TOKEN'], true)) {
                return true;
            }
        }

        return false;
    }

    /** O endereço do servidor do Vite, só quando `npm run dev` está rodando (arquivo public/hot). */
    private function origemDoVite(): ?string
    {
        $arquivo = public_path('hot');
        if (! is_file($arquivo)) {
            return null;
        }
        $url = trim((string) file_get_contents($arquivo));
        $partes = parse_url($url);
        if (! is_array($partes) || ! isset($partes['scheme'], $partes['host']) || ! in_array($partes['scheme'], ['http', 'https'], true)) {
            return null;
        }
        $host = str_contains($partes['host'], ':') && ! str_starts_with($partes['host'], '[') ? "[{$partes['host']}]" : $partes['host'];

        return "{$partes['scheme']}://{$host}".(isset($partes['port']) ? ":{$partes['port']}" : '');
    }
}
