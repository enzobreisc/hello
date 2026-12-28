<?php

use App\Correcao\CategoriaDoErro;

describe('CategoriaDoErro (o que o Difícil mostra no lugar da mensagem)', function () {
    it('teste que passou não tem categoria', function () {
        expect(CategoriaDoErro::de(true, null))->toBeNull();
    });

    it('classifica pelo tipo de falha, sem repetir a mensagem', function (string $mensagem, string $categoria) {
        expect(CategoriaDoErro::de(false, $mensagem))->toBe($categoria);
    })->with([
        'registrador' => ['AX não terminou com o valor esperado.', 'resultado diferente do esperado'],
        'saída' => ['O texto impresso pelo programa não é o esperado.', 'resultado diferente do esperado'],
        'sem mensagem' => ['', 'resultado diferente do esperado'],
        'montagem' => ['O programa não foi montado. Linha 14: XCHG precisa de 2 operandos.', 'o programa não foi montado'],
        'erro em execução' => ['O programa parou com erro. Acesso fora da memória.', 'erro de execução'],
        'SQL do jogador' => ['Seu SQL falhou (42601): Erro de sintaxe perto de `SELEC`.', 'erro de execução'],
        'teste que não rodou' => ['O teste não pôde ser executado.', 'erro de execução'],
        'instruções' => ['O programa gastou instruções demais para este teste: usou 3286 e o limite é 3000.', 'estourou o tempo ou o limite de instruções'],
        'laço sem fim' => ['O programa passou do limite de 10.000 instruções e foi interrompido.', 'estourou o tempo ou o limite de instruções'],
        'banco lento' => ['O banco demorou demais (ou a conexão caiu) neste teste.', 'estourou o tempo ou o limite de instruções'],
        'seq scan' => ['O plano ainda tem Seq Scan em pedidos.', 'plano ainda com Seq Scan'],
        'sort' => ['O plano ainda tem Sort.', 'plano de consulta ainda não é o esperado'],
        'lacuna' => ['Ainda há uma lacuna (____) para preencher.', 'ainda há lacunas no código'],
    ]);

    it('a categoria nunca é a mensagem: nada de nome, valor ou linha do teste escondido', function () {
        $c = CategoriaDoErro::de(false, 'Falta a linha "dono de src/auth/index.ts: Agente 2" no plano.');

        expect($c)->toBe('resultado diferente do esperado')->not->toContain('src/auth');
    });
});
