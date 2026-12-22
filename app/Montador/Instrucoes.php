<?php

namespace App\Montador;

/** O catálogo do que o montador entende: só o conjunto que as tarefas usam. */
final class Instrucoes
{
    /** Instruções de dois operandos. */
    public const DOIS = ['MOV', 'XCHG', 'ADD', 'XOR', 'OR', 'CMP'];

    /** Instruções de um operando que não é rótulo. */
    public const UM = ['INC', 'DEC', 'MUL', 'DIV', 'PUSH', 'POP'];

    /** Sem operando. */
    public const ZERO = ['NOP', 'RET'];

    /** Saltos, LOOP e CALL: o operando é um rótulo. */
    public const SALTOS = [
        'JMP', 'JE', 'JZ', 'JNE', 'JNZ', 'JC', 'JB', 'JNAE', 'JNC', 'JAE', 'JNB', 'JBE', 'JNA', 'JA', 'JNBE',
        'JL', 'JNGE', 'JGE', 'JNL', 'JLE', 'JNG', 'JG', 'JNLE', 'JS', 'JNS', 'JO', 'JNO', 'JP', 'JPE', 'JNP', 'JPO',
        'JCXZ', 'LOOP', 'CALL',
    ];

    public static function existe(string $mnemonico): bool
    {
        return in_array($mnemonico, [...self::DOIS, ...self::UM, ...self::ZERO, ...self::SALTOS, 'INT'], true);
    }

    /** @return list<string> */
    public static function todas(): array
    {
        return [...self::DOIS, ...self::UM, ...self::ZERO, 'INT', ...self::SALTOS];
    }
}
