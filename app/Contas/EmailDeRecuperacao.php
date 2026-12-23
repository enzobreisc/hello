<?php

namespace App\Contas;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/** O e-mail de "esqueci a senha": texto simples, em português, com o link de uso único. */
final class EmailDeRecuperacao extends Mailable
{
    public function __construct(public readonly ?string $nome, public readonly string $link, public readonly int $minutos) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'hello.*: trocar a senha');
    }

    public function content(): Content
    {
        return new Content(text: 'emails.recuperacao');
    }
}
